// Use string literals instead of enum for seeding
const Regiao = {
    Norte: 'Norte',
    Nordeste: 'Nordeste', 
    Centro_Oeste: 'Centro_Oeste',
    Sudeste: 'Sudeste',
    Sul: 'Sul'
};
import prisma from "../../db/db.js";

export default async function lojaSeed() {
    console.log("🔄 Seeding lojas...");

    try {
        // Delete existing records first
        await prisma.Loja.deleteMany({});
        console.log("🗑️ Registros existentes de lojas removidos");

        const users = await prisma.user.findMany({
        select: {
        id: true,
        }
        });
        
        const campanha = await prisma.campanha.findFirst({
        select: {
        id: true,
        }
        });

        if (!campanha) {
        console.log("⚠️ Nenhuma campanha encontrada. Execute o seed de campanhas primeiro.");
        return false;
        }

        const createdLojas = await prisma.Loja.createMany({
            data: [
                {
                    nome: "Loja Exemplo 1",
                    codigo: "LOJA1",
                    regiao: Regiao.Sul,
                    campanha_id: campanha.id,
                },
                {
                    nome: "Loja Exemplo 2",
                    codigo: "LOJA2",
                    regiao: Regiao.Norte,
                    campanha_id: campanha.id,
                },
                {
                    nome: "Loja Exemplo 3",
                    codigo: "LOJA3",
                    regiao: Regiao.Sul,
                    campanha_id: campanha.id,
                },
            ]
        });
        
        console.log(`✅ ${createdLojas.count} lojas criadas com sucesso!`);
        return true;
        
    } catch (error) {
        console.error("❌ Erro ao criar lojas:", error);
        throw error;
    }

};
