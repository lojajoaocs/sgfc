import bcrypt from "bcryptjs";
import prisma from "../../db/db.js";

export default async function userSeed() {
  console.log("🔄 Seeding users...");

  try {
    // Delete existing records first
    await prisma.user.deleteMany({});
    console.log("🗑️ Registros existentes de users removidos");

    const funcaoAdmin = await prisma.funcao.findUnique({
      where: {
        codigo: "ADMIN",
      },
      select: {
        id: true,
      }
    });

    const funcaoConsultor = await prisma.funcao.findUnique({
      where: {
        codigo: "CONSULTOR1",
      },
      select: {
        id: true,
      }
    });

    if (!funcaoAdmin || !funcaoConsultor) {
      console.log("⚠️ Funções não encontradas. Execute o seed de funções primeiro.");
      return false;
    }

    const password = "123456";
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const createdUsers = await prisma.user.createMany({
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
    });

    console.log(`✅ ${createdUsers.count} users criados com sucesso!`);
    return true;
  } catch (error) {
    console.error("❌ Erro ao criar users:", error);
    throw error;
  }
}
