import 'dotenv/config';
import tipoCapacidadeSeed from './backend/prisma/seeders/tipo_capacidade.seeder.js';
import capacidadeSeed from './backend/prisma/seeders/capacidade.seeder.js';
import prisma from './backend/db/db.js';

async function main() {
    console.log("🚀 Executando seed de tipos de capacidade e capacidades...");
    
    try {
        // First seed tipos de capacidade
        console.log("\n📋 === TIPOS DE CAPACIDADE ===");
        await tipoCapacidadeSeed();
        
        // Then seed capacidades
        console.log("\n🔧 === CAPACIDADES ===");
        await capacidadeSeed();
        
        console.log("\n✅ Seed completo finalizado com sucesso!");
        console.log("📊 Sistema de permissões configurado conforme capacidades.md");
        
    } catch (error) {
        console.error("❌ Erro no seed:", error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
