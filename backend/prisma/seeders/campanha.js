import prisma from "../../db/db.js";

async function deletaCampanha() {
    await prisma.campanha.deleteMany().finally();
    return true;
}

export default async function campanhaSeed() {
    
    const check = await prisma.campanha.findMany().then((data) => {
            if (data.length > 0) {
               deletaCampanha();
            }
        }).catch((error) => {
            console.error("Erro em Busca Campanha  pra ver se tem dados :", error);
            return false;       
        });

    try {
        await prisma.campanha.create({
            data: [
                {
                    nome: "Campanha inicial do sistemna",
                    descricao: "CAMP_INICIAL",
                
                },
            ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Campanha seeding error:", error);
        return false;
    }

};
