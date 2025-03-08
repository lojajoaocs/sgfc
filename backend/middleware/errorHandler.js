import { Prisma } from "@prisma/client";

export const errorHandler = async (error, req, res, next) => {    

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

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2014") {
        return res.status(400).json({ message: "Unique constraint failed" });
      }else{
        return res.status(400).json({ message: "Prisma error", error });
      }
    
    }

    console.error("Error:", error);  
    return res.status(500).json({ message: "Server error -> " + error });
  };