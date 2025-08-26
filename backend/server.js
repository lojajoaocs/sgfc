import express from "express";
import dotenv from "dotenv";
import session from "express-session";
import FileStore from "session-file-store";
import passport from "passport";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
//import cloudinary from "cloudinary";
import { v2 as cloudinary } from 'cloudinary';

import cors from "cors";

import authRoute from "./routes/auth/auth.routes.js";
import userRoute from "./routes/user.routes.js";
import googleAuthRoute from './routes/auth/googleAuth.routes.js';
import microsoftAuthRoute from './routes/auth/microsoftAuth.routes.js';
import jwtRoute from "./routes/auth/jwt.routes.js";
import funcaoRoute from "./routes/funcao.routes.js";
import tipoCapacidadeRoute from "./routes/tipoCapacidade.routes.js";
import capacidadeRoute from "./routes/capacidade.routes.js";
import tipoDespesaRoute from "./routes/tipoDespesa.routes.js";
import categoriaDespesaRoute from "./routes/categoriaDespesa.routes.js";
import categoriaPagamentoRoute from "./routes/categoriaPagamento.routes.js";
import tipoPagamentoRoute from "./routes/tipoPagamento.routes.js";
import metaRoute from "./routes/meta.routes.js";
import metaIndividualRoute from "./routes/metaIndividual.routes.js";
import metaIndividualVendaRoute from "./routes/metaIndividualVenda.routes.js";
import orphanSalesRoute from "./routes/orphanSales.routes.js";
import lojaRoute from "./routes/loja.routes.js";
import pontoExtraRoute from "./routes/pontoExtra.routes.js";
import vendaCorporativaRoute from "./routes/vendaCorporativa.routes.js";
import campanhaRoute from "./routes/campanha.routes.js";
import registroCaixaRoute from "./routes/registroCaixa.routes.js";
import registroDespesaRoute from "./routes/registroDespesa.routes.js";
import registroCaixaPontoExtraRoute from "./routes/registroCaixaPontoExtra.routes.js";
import registroDespesaPontoExtraRoute from "./routes/registroDespesaPontoExtra.routes.js";
import registroCaixaVendaCorporativaRoute from "./routes/registroCaixaVendaCorporativa.routes.js";
import registroDespesaVendaCorporativaRoute from "./routes/registroDespesaVendaCorporativa.routes.js";
import lojaCampanhaRoute from "./routes/lojaCampanha.routes.js";
import vendaCorporativaFuncionarioRoute from "./routes/vendaCorporativaFuncionario.routes.js";
import pontoExtraFuncionarioRoute from "./routes/pontoExtraFunctionario.routes.js";
import lojaFuncionarioRoute from "./routes/lojaFuncionario.routes.js";
import dashboardRoute from "./routes/dashboard.routes.js";
import annualComparisonRoute from "./routes/annualComparison.routes.js";


import { errorHandler } from "./middleware/errorHandler.js"

import "./lib/utils/googlePassport.js"
import "./lib/utils/microsoftPassport.js"
import "./lib/utils/jwtPassport.js"
import prisma from "./db/db.js";

dotenv.config();

const app = express();

//app.use(prisma);

app.use(errorHandler);

// Configure session store for production
const FileStoreSession = FileStore(session);
const sessionStore = process.env.NODE_ENV === 'production' 
  ? new FileStoreSession({
      path: './sessions',
      ttl: 86400, // 24 hours
      retries: 0
    })
  : undefined;

app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  name: 'sistemagfc.session',
  store: sessionStore,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax' // Allow cross-site cookies in production
  }
}));

app.use(passport.initialize());
app.use(passport.session());

app.use(cors({
  origin: [
    process.env.CLIENT_URL,
    "https://sistemagfc-1.onrender.com",    
    "https://sgfcitapema.onrender.com",
    "http://localhost:3000",
    "http://localhost:3001"
  ].filter(Boolean), // Remove undefined values
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie', 'X-Requested-With'],
  exposedHeaders: ['Set-Cookie'],
  optionsSuccessStatus: 200,
  preflightContinue: false
}));

// Additional CORS headers middleware for production
app.use((req, res, next) => {
  const allowedOrigins = [
    process.env.CLIENT_URL,
    "https://sistemagfc-1.onrender.com",
    "https://sgfcitapema.onrender.com",
    "http://localhost:3000",
    "http://localhost:3001"
  ].filter(Boolean);

   // Debug CORS in production
  if (process.env.NODE_ENV === 'production') {
    console.log('CORS - Allowed Origins:', allowedOrigins);
    console.log('CORS - Request Origin:', origin);
  }
  
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cookie, X-Requested-With');
  res.setHeader('Access-Control-Expose-Headers', 'Set-Cookie');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  
  next();
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Add security headers and logging for production
if (process.env.NODE_ENV === 'production') {
  // Security headers
  app.use((req, res, next) => {
    res.header('Cross-Origin-Embedder-Policy', 'unsafe-none');
    res.header('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });
  
  // Request logging for debugging
  app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`${timestamp} ${req.method} ${req.originalUrl} - ${req.ip}`);
    next();
  });
}

app.use('/api/auth', authRoute)
app.use('/api/user', userRoute)
app.use('/api/ga', googleAuthRoute);
app.use('/api/ma', microsoftAuthRoute);
app.use('/api/jwt', jwtRoute)
app.use('/api/funcao', funcaoRoute);
app.use('/api/tipo-capacidade', tipoCapacidadeRoute);
app.use('/api/capacidade', capacidadeRoute);
app.use('/api/tipo-despesa', tipoDespesaRoute);
app.use('/api/categoria-despesa', categoriaDespesaRoute);
app.use('/api/categoria-pagamento', categoriaPagamentoRoute);
app.use('/api/tipo-pagamento', tipoPagamentoRoute);
app.use('/api/meta-individual', metaIndividualRoute);
app.use('/api/meta-individual-venda', metaIndividualVendaRoute);
app.use('/api/orphan-sales', orphanSalesRoute);
app.use('/api/meta', metaRoute);
app.use('/api/loja', lojaRoute);
app.use('/api/venda-corporativa', vendaCorporativaRoute);
app.use('/api/ponto-extra', pontoExtraRoute);
app.use('/api/campanha', campanhaRoute);
app.use('/api/registro-caixa', registroCaixaRoute);
app.use('/api/registro-despesa', registroDespesaRoute);
app.use('/api/registro-caixa-ponto-extra', registroCaixaPontoExtraRoute);
app.use('/api/registro-despesa-ponto-extra', registroDespesaPontoExtraRoute);
app.use('/api/registro-caixa-venda-corporativa', registroCaixaVendaCorporativaRoute);
app.use('/api/registro-despesa-venda-corporativa', registroDespesaVendaCorporativaRoute);
app.use('/api/loja-campanha', lojaCampanhaRoute);
app.use('/api/ponto-extra-funcionario', pontoExtraFuncionarioRoute);
app.use('/api/venda-corporativa-funcionario', vendaCorporativaFuncionarioRoute);
app.use('/api/loja-funcionario', lojaFuncionarioRoute);
app.use('/api/dashboard', dashboardRoute);
app.use('/api/annual-comparison', annualComparisonRoute);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// Global error handler for API routes
app.use('/api/*', (err, req, res, next) => {
  console.error('API Error:', err);
  
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  res.status(err.status || 500).json({
    error: isDevelopment ? err.message : 'Internal server error',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString(),
    ...(isDevelopment && { stack: err.stack })
  });
});

// API-only server - Frontend should be deployed separately
app.get('/', (req, res) => {
  res.json({
    message: 'Sistema GFC API Server',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      dashboard: '/api/dashboard'
    },
    frontend: process.env.CLIENT_URL || 'Deploy frontend separately',
    timestamp: new Date().toISOString()
  });
});

// Handle startup errors and database connection
const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 API Server running on port ${PORT}`);
      console.log(`📁 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 CORS Origin: ${process.env.CLIENT_URL || 'https://sistemagfc.onrender.com' || "https://sgfcitapema.onrender.com"}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🎯 API-only mode: Frontend should be deployed separately`);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    console.error('🔍 Check your environment variables and database connection');
    
    // Exit gracefully
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🔄 SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🔄 SIGINT received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

// Start the server
startServer();
