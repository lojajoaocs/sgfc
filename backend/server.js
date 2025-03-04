import express from "express";
import dotenv from "dotenv";
import session from "express-session";
import passport from "passport";
import cookieParser from "cookie-parser";
import cors from "cors";
//import prisma from "./db/db.js";
import { PrismaClient } from "@prisma/client";
import { withAccelerate } from '@prisma/extension-accelerate'

const prisma = new PrismaClient().$extends(withAccelerate())

dotenv.config();

const app = express();

app.use(session({
    secret:process.env.JWT_SECRET,
    resave:false,
    saveUninitialized:true
  }));

  app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(cookieParser());

app.get('/', (req,res)=>{
       res.send('Redirecionamento logout');
  });

async function main () {
try {
    const capacidades = await prisma.capacidade.create({
        data: {
            descricao:'Administrador',
            codigo:'ADMIN',
            tipo_capacidade_id:'06b94bd4-2822-4a24-88b6-2135d8530012'

        },
    });
    
} catch (error) {
    console.log('Erro ao criar capacidade', error);
    
}
    
    /* const capacidades = await prisma.campanha.create({
        data: {
            nome: 'Teste',
            descricao:'teteste',
            data_inicial:'2023-01-01',
            data_final:'2023-01-01',
        },
    }); */
    //console.log(capacidades);
}
main()

  
app.listen(PORT, () =>{
    console.log(`Server Listen on port a ${PORT}`);
    console.log('TESTE')
    //connectMongoDB();
});