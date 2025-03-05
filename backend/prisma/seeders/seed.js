import prisma from "../../db/db.js";
import userSeed from "./user.seeder.js";
import tipoCapacidadeSeed from './tipo_capacidade.seeder.js';
import capacidadeSeed from './capacidade.seeder.js';
import funcaoSeed from './funcao.seeder.js';
import lojaSeed from "./loja.seeder.js";


async function seed() {

  const tipoCapacidade = tipoCapacidadeSeed();
  if (tipoCapacidade) {
    console.log("tipoCapacidade seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } else {
    console.log("Tipo Capacidade seeding failed.");
  }

  const capacidade = capacidadeSeed();
  if (capacidade) {
    console.log("Capacidade seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } else {
    console.log("Caoacidade seeding failed.");
  }

  const funcao = funcaoSeed();
  if (funcao) {
    console.log("funcao seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } else {
    console.log("Funcao seeding failed.");
  }
  
  const user = userSeed();
  if (user) {
    console.log("User seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } else {
    console.log("User seeding failed.");
  }

  const loja = lojaSeed();
  if (loja) {
    console.log("Loja seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } else {
    console.log("Loja seeding failed.");
  }

  (async () => await prisma.$disconnect());
  
}

seed()
  .catch((error) => {
    console.error("Seeding error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
