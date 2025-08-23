# Deploy Configuration Guide

## Architecture Overview
This application uses a **separate backend and frontend deployment** approach:

- **Backend**: API server only (Node.js/Express + Prisma)
- **Frontend**: React SPA (Vite build)

## Backend Deploy (Current)
**Service Type**: Web Service  
**Repository**: This repo  
**Build Command**: `npm install && npm run build`  
**Start Command**: `npm start`  
**Root Directory**: `/` (root of repo)

### Backend Environment Variables:
```bash
NODE_ENV=production
DATABASE_URL=your_postgres_connection_string
JWT_SECRET=your_jwt_secret_here
CLIENT_URL=https://your-frontend-domain.onrender.com
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

## Frontend Deploy (To be created)
**Service Type**: Static Site  
**Repository**: This repo  
**Build Command**: `cd frontend && npm install && npm run build`  
**Publish Directory**: `frontend/dist`  
**Root Directory**: `/` (root of repo)

### Frontend Environment Variables:
```bash
VITE_BASE_URL_API=https://your-backend-domain.onrender.com/api
```

## Current URLs
- **Backend API**: https://sistemagfc.onrender.com
- **Frontend**: To be deployed

## Testing
Once both are deployed:
- **Health Check**: `https://backend-url/api/health`
- **Frontend**: `https://frontend-url/`
- **Login**: Frontend should connect to backend API

## Notes
- Backend and frontend are deployed independently
- Frontend calls backend API via CORS
- Session cookies work across domains with proper CORS setup
- Both services can scale independently
