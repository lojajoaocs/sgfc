import prisma from "../../db/db.js";

export default function userSeed() {
try {
  prisma.user.createMany({
    data: [
      {
        email: "admin@admin.com",
        password: "123456",
        username: "admin",
      },
      {
        email: "admin2@admin.com",
        password: "123456",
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
