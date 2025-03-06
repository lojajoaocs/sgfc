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
  const password = "123456";
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password,salt);

  prisma.user.createMany({
    data: [
      {
        email: "admin@admin.com",
        password: hashedPassword,
        username: "admin",
      },
      {
        email: "admin2@admin.com",
        password: hashedPassword,
        username: "admin2",
      },
    ],
  }).finally();
  return true;
} catch (error) {
  console.log("Error in userSeed", error);
  return false;
}

}
