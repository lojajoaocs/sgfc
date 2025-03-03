import express from "express";
import dotenv from "dotenv";
import session from "express-session";
import passport from "passport";
import cookieParser from "cookie-parser";
import cors from "cors";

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

app.listen(PORT, () =>{
    console.log(`Server Listen on port ${PORT}`);
    //connectMongoDB();
});