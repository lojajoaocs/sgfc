import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();
const prisma = new PrismaClient();

async function checkTables() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      AND table_name != '_prisma_migrations'
      ORDER BY table_name;
    `;
    
    console.log(`\n📋 Found ${tables.length} application tables:`);
    tables.forEach(t => console.log(`  - ${t.table_name}`));

    // Test if models work
    console.log('\n🧪 Testing Prisma models:');
    console.log('Has Campanha:', !!prisma.Campanha);
    console.log('Has User:', !!prisma.User);
    console.log('Has Loja:', !!prisma.Loja);
    console.log('Has Tipo_Pagamento:', !!prisma.Tipo_Pagamento);

    if (prisma.Campanha) {
      const campanhasCount = await prisma.Campanha.count();
      console.log('\n📊 Current data:');
      console.log(`  - Campanhas: ${campanhasCount}`);
      
      const usersCount = await prisma.User.count();
      console.log(`  - Users: ${usersCount}`);
      
      const lojasCount = await prisma.Loja.count();
      console.log(`  - Lojas: ${lojasCount}`);
    }

    // Check indexes
    const indexes = await prisma.$queryRaw`
      SELECT indexname, tablename 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND indexname LIKE '%_idx'
      ORDER BY tablename, indexname;
    `;
    
    console.log(`\n🚀 Performance indexes: ${indexes.length}`);
    indexes.forEach(idx => console.log(`  - ${idx.tablename}.${idx.indexname}`));

  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkTables();
