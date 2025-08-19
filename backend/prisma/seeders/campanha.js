import prisma from "../../db/db.js";

export default async function campanhaSeed() {
    console.log("🔄 Seeding campanhas...");
    
    try {
        // Delete existing records first
        await prisma.Campanha.deleteMany({});
        console.log("🗑️ Registros existentes de campanhas removidos");

        const createdCampanha = await prisma.Campanha.create({
            data: {
                nome: "Campanha inicial do sistema",
                descricao: "CAMP_INICIAL"
            }
        });
        
        console.log(`✅ Campanha criada com sucesso! ID: ${createdCampanha.id}`);
        return true;
        
    } catch (error) {
        console.error("❌ Erro ao criar campanha:", error);
        throw error;
    }

};
