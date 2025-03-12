import prisma from "../../db/db.js";
import userSeed from "./user.seeder.js";
import tipoCapacidadeSeed from './tipo_capacidade.seeder.js';
import capacidadeSeed from './capacidade.seeder.js';
import funcaoSeed from './funcao.seeder.js';
import lojaSeed from "./loja.seeder.js";
import lojaFuncionarioSeed from "./loja_funcionario.seeder.js";


async function seed() {

  try {
    const campanha = await campanhaSeed();
    if (campanha) {
      console.log("campanha seeding completed successfully.");
      //(async () => await prisma.$disconnect());
    } 
  } catch (error) {
    console.log("campanha seeding failed.");
  }

   try {
    const tipoCapacidade = await tipoCapacidadeSeed();
    if (tipoCapacidade) {
      console.log("tipoCapacidade seeding completed successfully.");
      //(async () => await prisma.$disconnect());
    } 
  } catch (error) {
    console.log("tipoCapacidade seeding failed.");
  }
 
  try {
    const capacidade = await capacidadeSeed();
    if (capacidade) {
      console.log("Capacidade seeding completed successfully.");
    }
    
  } catch (error) {
    console.log("Capacidade seeding failed.");
  }
 
  try {
    const funcao = await funcaoSeed();
  if (funcao) {
    console.log("funcao seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } 
    
  } catch (error) {
    console.log("funcao seeding failed.");
  }
  
 /*  try {
    const user = await userSeed();
  if (user) {
    console.log("User seeding completed successfully.");
    //(async () => await prisma.$disconnect());
  } 
  } catch (error) {
    console.log("User seeding failed.");    
  }
  
  try {
    const loja = await lojaSeed();
    if (loja) {
      console.log("Loja seeding completed successfully.");
      //(async () => await prisma.$disconnect());
    }
    
  } catch (error) {
    console.log("Loja seeding failed.");
    
  }
 
  try {
    const lojaFunc = await lojaFuncionarioSeed();
    if (lojaFunc) {
      console.log("Loja funcionario seeding completed successfully.");
      //(async () => await prisma.$disconnect());
    } 
  } catch (error) {
    console.log("Loja lojaFuncionarioSeed failed.");
  }
 */
  (async () => await prisma.$disconnect());
  
}

seed()
  .catch((error) => {
    console.error("Seeding error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
