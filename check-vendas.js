import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkVendas() {
    try {
        console.log('🔍 Verificando vendas no banco...');
        
        const vendas = await prisma.meta_individual_venda.findMany({
            include: {
                meta_individual: {
                    include: {
                        colaborador: {
                            select: {
                                id: true,
                                username: true,
                                email: true
                            }
                        },
                        meta: {
                            include: {
                                loja_campanha: {
                                    include: {
                                        loja: {
                                            select: {
                                                id: true,
                                                nome: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            orderBy: {
                data_venda: 'desc'
            }
        });

        console.log(`📊 Total de vendas encontradas: ${vendas.length}`);
        
        if (vendas.length > 0) {
            console.log('📋 Primeiras 3 vendas:');
            vendas.slice(0, 3).forEach((venda, index) => {
                console.log(`\n${index + 1}. ID: ${venda.id}`);
                console.log(`   Data: ${venda.data_venda}`);
                console.log(`   Valor: ${venda.valor} centavos`);
                console.log(`   Descrição: ${venda.descricao || 'Sem descrição'}`);
                console.log(`   Meta Individual ID: ${venda.meta_individual_id || 'NULL (órfã)'}`);
                console.log(`   Colaborador: ${venda.meta_individual?.colaborador?.username || 'N/A'}`);
                console.log(`   Loja: ${venda.meta_individual?.meta?.loja_campanha?.loja?.nome || 'N/A'}`);
            });
        }
        
    } catch (error) {
        console.error('❌ Erro ao verificar vendas:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkVendas();
