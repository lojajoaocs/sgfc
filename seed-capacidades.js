import 'dotenv/config';
import capacidadeSeed from './backend/prisma/seeders/capacidade.seeder.js';
import prisma from './backend/db/db.js';

async function main() {
    console.log("🚀 Executando seed de capacidades...");
    
    try {
        await capacidadeSeed();
        console.log("✅ Seed de capacidades finalizado com sucesso!");
    } catch (error) {
        console.error("❌ Erro no seed de capacidades:", error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
