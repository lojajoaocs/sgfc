# Deploy Configuration Guide - Sistema GFC

## Architecture Overview
This application uses a **separate backend and frontend deployment** approach:

- **Backend**: API server only (Node.js/Express + Prisma)
- **Frontend**: React SPA (Vite build)

## ✅ Backend Deploy (DEPLOYED)
**Service Type**: Web Service  
**Repository**: This repo  
**Build Command**: `npm install && npm run build`  
**Start Command**: `npm start`  
**Root Directory**: `/` (root of repo)  
**URL**: https://sistemagfc.onrender.com

### Backend Environment Variables:
```bash
NODE_ENV=production
DATABASE_URL=your_postgres_connection_string
JWT_SECRET=your_jwt_secret_here
CLIENT_URL=https://sistemagfc-1.onrender.com
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret

# Google OAuth (if used)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Microsoft OAuth (if used)
MICROSOFT_CLIENT_ID=your_microsoft_client_id
MICROSOFT_CLIENT_SECRET=your_microsoft_client_secret
```

## 🔄 Frontend Deploy (TO CREATE)
**Service Type**: Static Site  
**Repository**: This repo  
**Build Command**: `cd frontend && npm install && npm run build`  
**Publish Directory**: `frontend/dist`  
**Root Directory**: `/` (root of repo)  
**URL**: https://sistemagfc-1.onrender.com

### Frontend Environment Variables:
```bash
VITE_BASE_URL_API=https://sistemagfc.onrender.com/api
```

## 🔗 OAuth Configuration

### 🟦 Google OAuth Configuration

#### Google Cloud Console Setup:
1. Go to: https://console.cloud.google.com/apis/credentials
2. Create/Edit OAuth 2.0 Client ID
3. Add these **Authorized JavaScript origins**:
```
https://sistemagfc-1.onrender.com
https://sistemagfc.onrender.com
```

4. Add these **Authorized redirect URIs**:
```
https://sistemagfc.onrender.com/api/ga/callback
https://sistemagfc-1.onrender.com/login/callback
```

### 🟦 Microsoft OAuth Configuration

#### Azure App Registration Setup:
1. Go to: https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade
2. Select your app registration or create new one
3. Go to **Authentication** tab
4. Under **Platform configurations**, add/edit **Single-page application (SPA)**

#### Redirect URIs for SPA:
```
https://sistemagfc-1.onrender.com/login/callback
https://sistemagfc-1.onrender.com/
```

#### Redirect URIs for Web (Backend):
```
https://sistemagfc.onrender.com/api/ma/callback
```

#### Additional Microsoft Settings:
- **Supported account types**: Accounts in any organizational directory (Any Azure AD directory - Multitenant)
- **Allow public client flows**: No
- **Access tokens**: Enabled
- **ID tokens**: Enabled

#### API Permissions needed:
- Microsoft Graph → User.Read (Delegated)
- Microsoft Graph → openid (Delegated)
- Microsoft Graph → profile (Delegated)
- Microsoft Graph → email (Delegated)

## 📊 Current Status
- ✅ **Backend API**: https://sistemagfc.onrender.com
- 🔄 **Frontend**: https://sistemagfc-1.onrender.com (TO DEPLOY)

## 🧪 Testing Endpoints
Once both are deployed:
- **Health Check**: https://sistemagfc.onrender.com/api/health
- **API Root**: https://sistemagfc.onrender.com/api
- **Frontend**: https://sistemagfc-1.onrender.com/
- **Login Test**: Frontend login should redirect to backend OAuth

## 📝 Deploy Steps
1. ✅ Backend deployed and running
2. 🔄 Create Static Site for frontend with above configuration
3. 🔄 Configure environment variables in both services
4. 🔄 Update Google OAuth settings with redirect URIs
5. 🔄 Update Microsoft OAuth settings with redirect URIs
6. 🔄 Test authentication flow (Google + Microsoft)

## 🛠️ Quick Configuration Checklist

### Backend Environment Variables to Set:
- [x] `NODE_ENV=production`
- [x] `DATABASE_URL=...`
- [x] `JWT_SECRET=...`
- [ ] `CLIENT_URL=https://sistemagfc-1.onrender.com`
- [ ] `GOOGLE_CLIENT_ID=...`
- [ ] `GOOGLE_CLIENT_SECRET=...`
- [ ] `MICROSOFT_CLIENT_ID=...`
- [ ] `MICROSOFT_CLIENT_SECRET=...`

### Frontend Environment Variables to Set:
- [ ] `VITE_BASE_URL_API=https://sistemagfc.onrender.com/api`

### OAuth Providers to Configure:
- [ ] Google Cloud Console - Add redirect URIs
- [ ] Microsoft Azure - Add redirect URIs and permissions

## ⚡ Performance Optimizations

### Bundle Optimization:
- **Manual chunking**: Libraries separated into logical chunks
- **Size limit**: Increased to 1MB for better performance
- **Vendor chunks**: React, Charts, Icons, HTTP, Utils, Export libraries
- **Result**: Faster loading with better caching

### Build Optimization:
- **npm audit fix**: Removed from build (causes failures with xlsx vulnerability)
- **Sourcemaps**: Disabled for production (smaller bundle)
- **Asset organization**: Proper directory structure

### ⚠️ Known Issues:
- **xlsx vulnerability**: High severity (GHSA-4r6h-8v6p-xvw6, GHSA-5pgg-2g8v-p4x9)
- **Impact**: Prototype pollution + ReDoS (required for Excel exports)
- **Mitigation**: Server-side validation, controlled user input only
- **Status**: No fix available, dependency actively used
- **Future**: Consider migrating to ExcelJS or server-side only exports

### Security Notes:
- **xlsx vulnerability** is monitored but currently unavoidable
- **npm audit fix** removed from build commands (would fail deploy)
- All user inputs are validated server-side
- Export functionality is admin-only with proper authentication

## Notes
- Backend and frontend are deployed independently
- Frontend calls backend API via CORS
- Session cookies work across domains with proper CORS setup
- OAuth redirects go to backend, then redirect to frontend
- Both services can scale independently
