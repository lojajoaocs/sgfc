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
  origin: process.env.CLIENT_URL || "https://sistemagfc.onrender.com",
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  optionsSuccessStatus: 200
}));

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

// Serve static files from frontend build in production (AFTER API routes)
if (process.env.NODE_ENV === 'production') {
  const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
  const indexPath = path.join(frontendDistPath, 'index.html');
  
  // Check if frontend build exists
  import('fs').then(fs => {
    if (fs.existsSync(indexPath)) {
      app.use(express.static(frontendDistPath));
      
      // Catch-all handler: send back index.html for any non-API routes
      app.get('*', (req, res) => {
        res.sendFile(indexPath);
      });
      
      console.log('🎯 Frontend served from:', frontendDistPath);
    } else {
      console.warn('⚠️ Frontend build not found at:', frontendDistPath);
      console.warn('🔨 Run "npm run build" to generate frontend files');
      
      // Fallback for missing frontend
      app.get('*', (req, res) => {
        res.status(503).json({
          error: 'Frontend not available',
          message: 'Application is building, please wait...',
          timestamp: new Date().toISOString()
        });
      });
    }
  }).catch(err => {
    console.error('❌ Error checking frontend build:', err);
    
    // Fallback for filesystem errors
    app.get('*', (req, res) => {
      res.status(500).json({
        error: 'Server configuration error',
        message: 'Please contact administrator',
        timestamp: new Date().toISOString()
      });
    });
  });
} else {
  app.get('/', (req, res) => {
    res.send('Sistema GFC Backend - Development Mode');
  });
}

// Handle startup errors and database connection
const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📁 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 CORS Origin: ${process.env.CLIENT_URL || 'https://sistemagfc.onrender.com'}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
      
      if (process.env.NODE_ENV === 'production') {
        console.log('🎯 Frontend served from /frontend/dist');
      }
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
