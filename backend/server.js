import express from "express";
import dotenv from "dotenv";
import session from "express-session";
import passport from "passport";
import cookieParser from "cookie-parser";
//import cloudinary from "cloudinary";
import cors from "cors";

import authRoute from "./routes/auth/auth.route.js";
import userRoute from "./routes/user.route.js";
import googleAuthRoute from './routes/auth/googleAuth.route.js';
import microsoftAuthRoute from './routes/auth/microsoftAuth.route.js';
import jwtRoute from "./routes/auth/jwt.route.js";
import funcaoRoute from "./routes/funcao.route.js";

import { errorHandler } from "./middleware/errorHandler.js"

/*import usuarioRoute from "./routes/usuario.route.js";
import categoriaDespesaRoute from "./routes/categoriaDespesa.route.js";
import categoriaPagamentoRoute from "./routes/categoriaPagamento.route.js";

import capacidadeRoute from "./routes/capacidade.route.js";
import lojaRoute from "./routes/loja.route.js";
import pontoExtraRoute from "./routes/pontoExtra.route.js";
import vendaDiretaRoute from "./routes/vendaDireta.route.js";
import metaRoute from "./routes/meta.route.js";
import metaIndividualRoute from "./routes/metaIndividual.route.js";
import registroCaixaRoute from "./routes/registroCaixa.route.js";
import registroDespesaRoute from "./routes/registroDespesa.route.js";
import tipoCapacidadeRoute from "./routes/tipoCapacidade.route.js";
import tipoDespesaRoute from "./routes/tipoDespesa.route.js";
import tipoPagamentoRoute from "./routes/tipoPagamento.route.js"; */

//import { authMiddleware, protect } from "./middleware/authMiddleware.js";

import  "./lib/utils/googlePassport.js"
import  "./lib/utils/microsoftPassport.js" 
import  "./lib/utils/jwtPassport.js"
import prisma from "./db/db.js";


dotenv.config();

const app = express();

//app.use(prisma);

app.use(errorHandler);

app.use(session({
  secret:process.env.JWT_SECRET,
  resave:false,
  saveUninitialized:true
}));

app.use(passport.initialize());
app.use(passport.session());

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

app.use('/api/auth', authRoute)
app.use('/api/user', userRoute)
app.use('/api/ga', googleAuthRoute);
app.use('/api/ma', microsoftAuthRoute);
app.use('/api/jwt', jwtRoute)
app.use('/api/funcao', funcaoRoute);
/*app.use('/api/auth', authRoute)
app.use('/api/user', usuarioRoute)
app.use('/api/capacidade', capacidadeRoute);
app.use('/api/categoria-despesa', categoriaDespesaRoute);
app.use('/api/categoria-pagamento', categoriaPagamentoRoute);

app.use('/api/loja', lojaRoute);
app.use('/api/meta-individual', metaIndividualRoute);
app.use('/api/meta', metaRoute);
app.use('/api/ponto-extra', pontoExtraRoute);
app.use('/api/registro-caixa', registroCaixaRoute); 
app.use('/api/registro-despesa', registroDespesaRoute);
app.use('/api/tipo-capacidade', tipoCapacidadeRoute);
app.use('/api/tipo-despesa', tipoDespesaRoute);
app.use('/api/tipo-pagamento', tipoPagamentoRoute);
app.use('/api/venda-direta', vendaDiretaRoute); */


app.listen(PORT, () =>{
    console.log(`Server Listen on port ${PORT}`);
});
