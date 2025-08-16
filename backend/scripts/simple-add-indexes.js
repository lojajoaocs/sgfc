// Simple script to add indexes without complex Prisma configuration
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
const envPaths = [
    path.join(process.cwd(), '.env'),
    path.join(__dirname, '../../.env'),
    path.join(__dirname, '../.env')
];

let envLoaded = false;
for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
        config({ path: envPath });
        console.log(`🔧 Loaded environment from: ${envPath}`);
        envLoaded = true;
        break;
    }
}

if (!envLoaded) {
    console.log('⚠️  .env file not found, trying process.env');
}

if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not found in environment variables');
    process.exit(1);
}

// Import Prisma Client with minimal config
async function addIndexes() {
    try {
        // Dynamic import to avoid schema validation issues
        const { PrismaClient } = await import('@prisma/client');
        
        const prisma = new PrismaClient({
            log: ['query', 'info', 'warn', 'error'],
        });

        console.log('🔍 Adding dashboard indexes...');
        
        // Read the SQL file - try multiple possible paths
        let sqlFile;
        const possiblePaths = [
            path.join(__dirname, '../prisma/migrations/add_dashboard_indexes.sql'),
            path.join(process.cwd(), 'backend/prisma/migrations/add_dashboard_indexes.sql'),
            path.join(process.cwd(), 'prisma/migrations/add_dashboard_indexes.sql')
        ];
        
        for (const testPath of possiblePaths) {
            if (fs.existsSync(testPath)) {
                sqlFile = testPath;
                break;
            }
        }
        
        if (!sqlFile) {
            throw new Error(`SQL file not found. Tried: ${possiblePaths.join(', ')}`);
        }
        
        console.log(`📄 Using SQL file: ${sqlFile}`);
        const sqlContent = fs.readFileSync(sqlFile, 'utf8');
        
        // Split by lines and process each CREATE INDEX statement
        const lines = sqlContent.split('\n');
        const indexStatements = [];
        
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('CREATE INDEX')) {
                indexStatements.push(trimmed);
            }
        }
        
        console.log(`📋 Found ${indexStatements.length} index statements to execute`);
        
        // Execute each index statement individually
        for (let i = 0; i < indexStatements.length; i++) {
            const statement = indexStatements[i];
            const indexName = statement.match(/"([^"]+)"/)?.[1] || `index_${i + 1}`;
            
            try {
                console.log(`⚡ Creating index: ${indexName}`);
                await prisma.$executeRawUnsafe(statement);
                console.log(`✅ Index created: ${indexName}`);
            } catch (error) {
                if (error.message.includes('already exists')) {
                    console.log(`⚠️  Index already exists: ${indexName}`);
                } else {
                    console.error(`❌ Failed to create index ${indexName}:`, error.message);
                }
            }
        }
        
        console.log('🎉 All indexes processed successfully!');
        await prisma.$disconnect();
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

addIndexes();
