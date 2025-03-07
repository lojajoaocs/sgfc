import prisma from "../db/db.js";

export const errorHandler = async (error, req, res, next) => {    

  async () => await prisma.$disconnect();

  if (error.name === "MongoError" && error.code === 11000) {
      return res.status(400).json({ message: "Duplicate key error" });
    }
  
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: 'Erro de validação => ' + error.message });
    }
  
    if (error.code === 11000) {
      return res.status(400).json({ message: "Duplicate key error" });
    }
  
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid ID" });
    }

    console.error("Error:", error);  
    return res.status(500).json({ message: "Server error -> " + error });
  };