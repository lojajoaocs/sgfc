import prisma from "../../db/db.js";

export default async function userSeed() {

const funcaoAdmin = await prisma.funcao.findUnique({
          where: {
              codigo: "ADMIN",
              },
              select: {
                  id: true,
              }
          }).finally();

const funcaoConsultor = await prisma.funcao.findUnique({
            where: {
                codigo: "CONSULTOR1",
                },
                select: {
                    id: true,
                }
            }).finally();
  
try {
  prisma.user.createMany({
    data: [
      {
        email: "admin@admin.com",
        password: "123456",
        username: "admin",
        funcao: funcaoAdmin,
      },
      {
        email: "admin2@admin.com",
        password: "123456",
        username: "admin2",
        funcao: funcaoConsultor,
      },
    ],
  }).finally();
  return true;
} catch (error) {
  console.log("Error in userSeed", error);
  return false;
}

}
