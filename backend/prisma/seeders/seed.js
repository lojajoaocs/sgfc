import prisma from "../../db/db.js";
import userSeed from "./user.seeder.js";


async function seed() {
  
  const user = userSeed();
  if (user) {
    console.log("User seeding completed successfully.");
    (async () => await prisma.$disconnect());
  } else {
    console.log("User seeding failed.");
  }
  
}

seed()
  .catch((error) => {
    console.error("Seeding error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
