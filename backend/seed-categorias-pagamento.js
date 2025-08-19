import dotenv from 'dotenv';
import categoriaPagamentoSeed from './prisma/seeders/categoria_pagamento.seeder.js';

// Load environment variables
dotenv.config({ path: '../.env' });

async function runCategoriaPagamentoSeed() {
    try {
        console.log('🚀 Executando seeder específico de categorias de pagamento...');
        await categoriaPagamentoSeed();
        console.log('✅ Seeder de categorias de pagamento concluído com sucesso!');
    } catch (error) {
        console.error('❌ Erro ao executar seeder de categorias de pagamento:', error);
        process.exit(1);
    }
}

runCategoriaPagamentoSeed();
