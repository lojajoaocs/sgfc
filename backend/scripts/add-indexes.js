import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Prisma with the correct schema path
const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL
        }
    }
});

async function addIndexes() {
    try {
        console.log('Adding dashboard indexes...');
        
        // Read the SQL file
        const sqlFile = path.join(__dirname, '../prisma/migrations/add_dashboard_indexes.sql');
        const sqlContent = fs.readFileSync(sqlFile, 'utf8');
        
        // Split by semicolon and execute each statement
        const statements = sqlContent
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
        
        for (const statement of statements) {
            if (statement.trim()) {
                console.log('Executing:', statement.substring(0, 60) + '...');
                await prisma.$executeRawUnsafe(statement);
            }
        }
        
        console.log('✅ All indexes added successfully!');
    } catch (error) {
        console.error('❌ Error adding indexes:', error.message);
    } finally {
        await prisma.$disconnect();
    }
}

addIndexes();
