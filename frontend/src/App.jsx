import { lazy, Suspense, useEffect, useState, createContext, useContext, useCallback } from "react";
import { Route, Routes, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Loading from "./components/Loading";
import { usePermissions } from "./hooks/usePermissions";
import VendaCorporativaPage from "./pages/vendasCorporativas/VendaCorporativaPage";
import PontoExtraPage from "./pages/pontosExtras/PontoExtraPage";
import CallbackPage from "./pages/CallbackPage";
import { isTokenValid } from "./utils/tokenUtils"; // Import the utility function

// Lazy load components for better performance
const LoginPage = lazy(() => import("./pages/loginPage/LoginPage"));
const HomePage = lazy(() => import("./pages/homePage/HomePage"));
const HomePageAdmin = lazy(() => import("./pages/homePageAdmin/HomePageAdmin"));
const LayoutAppComponent = lazy(() => import("./components/LayoutApp"));
const LayoutAppAdminComponent = lazy(() => import("./components/LayoutAppAdmin"));

// Lazy load feature pages
const UserList = lazy(() => import("./pages/usuarios/UsersList"));
const CapacidadesHandle = lazy(() => import("./pages/capacidades/CapacidadesHandle"));
const CampanhaPage = lazy(() => import("./pages/campanhas/CampanhaPage"));
const LojaPage = lazy(() => import("./pages/lojas/LojaPage"));
const FuncaoPage = lazy(() => import("./pages/funcoes/FuncaoPage"));
const MetaPage = lazy(() => import("./pages/metas/MetaPage"));
const MetaIndividualPage = lazy(() => import("./pages/metasIndividuais/MetaIndividualPage"));
const TipoDespesaPage = lazy(() => import("./pages/tiposDespesas/TipoDespesaPage"));
const CategoriaDespesaPage = lazy(() => import("./pages/categoriasDespesas/CategoriaDespesaPage"));
const TipoPagamentoPage = lazy(() => import("./pages/tiposPagamentos/TipoPagamentoPage"));
const CategoriaPagamentoPage = lazy(() => import("./pages/categoriasPagamentos/CategoriaPagamentoPage"));
const RegistroDespesaPage = lazy(() => import("./pages/registrosDespesa/RegistroDespesaPage"));
const RegistroCaixaPage = lazy(() => import("./pages/registrosCaixa/RegistroCaixaPage"));
const RegistroCaixaSistemaPage = lazy(() => import("./pages/registrosCaixa/RegistroCaixaSistemaPage"));
const RegistroDespesaVendaCorporativaPage = lazy(() => import("./pages/registrosDespesaVendaCorporativa/RegistroDespesaVendaCorporativaPage"));
const RegistroDespesaPontoExtraPage = lazy(() => import("./pages/registrosDespesaPontoExtra/RegistroDespesaPontoExtraPage"));

// Add new lazy loaded pages for Registro Caixa Ponto Extra and Venda Corporativa
const RegistroCaixaPontoExtraPage = lazy(() => import("./pages/registrosCaixaPontoExtra/RegistroCaixaPontoExtraPage"));
const RegistroCaixaPontoExtraSistemaPage = lazy(() => import("./pages/registrosCaixaPontoExtra/RegistroCaixaPontoExtraSistemaPage"));
const RegistroCaixaVendaCorporativaPage = lazy(() => import("./pages/registrosCaixaVendaCorporativa/RegistroCaixaVendaCorporativaPage"));
const RegistroCaixaVendaCorporativaSistemaPage = lazy(() => import("./pages/registrosCaixaVendaCorporativa/RegistroCaixaVendaCorporativaSistemaPage"));
const MegaMenuPage = lazy(() => import("./pages/MegaMenuPage"));

// Error Boundary Component
const ErrorBoundary = ({ children }) => {
  return (
    <div className="error-boundary">
      {children}
    </div>
  );
};

// Create a context for token validation
const TokenContext = createContext(null);

// Token validation provider component
const TokenValidationProvider = ({ children }) => {
  const [isValid, setIsValid] = useState(null);
  const [lastChecked, setLastChecked] = useState(0);
  const [justLoggedIn, setJustLoggedIn] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Function to check token validity with throttling
  const checkTokenValidity = useCallback(() => {
    const now = Date.now();
    
    // Skip validation immediately after login to avoid race condition
    if (justLoggedIn) {
      console.log('TokenValidation - skipping check, just logged in');
      return true;
    }
    
    // Only check if we haven't checked in the last 30 seconds
    if (now - lastChecked > 30000 || isValid === null) {
      const valid = isTokenValid();
      setIsValid(valid);
      setLastChecked(now);

      if (!valid && location.pathname !== '/') {
        console.log('TokenValidation - invalid token, redirecting to /');
        navigate('/', { replace: true });
      }

      return valid;
    }
    return isValid;
  }, [isValid, lastChecked, location.pathname, navigate, justLoggedIn]);

  // Listen for login event to skip immediate validation
  useEffect(() => {
    const handleUserLoggedIn = () => {
      console.log('TokenValidation - user logged in, setting justLoggedIn flag');
      setJustLoggedIn(true);
      setIsValid(true);
      
      // Reset the flag after a short delay
      setTimeout(() => {
        console.log('TokenValidation - resetting justLoggedIn flag');
        setJustLoggedIn(false);
      }, 500);
    };

    window.addEventListener('user-logged-in', handleUserLoggedIn);
    return () => window.removeEventListener('user-logged-in', handleUserLoggedIn);
  }, []);

  // Check token on mount and path change
  useEffect(() => {
    checkTokenValidity();
  }, [location.pathname, checkTokenValidity]);

  return (
    <TokenContext.Provider value={{ isValid, checkTokenValidity }}>
      {children}
    </TokenContext.Provider>
  );
};

// Hook to use token validation
const useTokenValidation = () => {
  const context = useContext(TokenContext);
  if (!context) {
    throw new Error('useTokenValidation must be used within a TokenValidationProvider');
  }
  return context;
};

// Protected route component using usePermissions hook
const ProtectedRoute = ({ children, requiredPermission = [] }) => {
  const { isLoading, user, checkPermission } = usePermissions();
  const navigate = useNavigate();
  const { isValid, checkTokenValidity } = useTokenValidation();

  useEffect(() => {
    console.log('ProtectedRoute effect:', { 
      isLoading, 
      user: !!user, 
      userId: user?.id,
      isValid, 
      requiredPermission,
      path: window.location.pathname 
    });

    // Call checkTokenValidity to ensure token is checked when component mounts
    const tokenIsValid = checkTokenValidity();

    // If token is invalid, redirect to login
    if (!tokenIsValid) {
      console.log('Token invalid, redirecting to /');
      navigate('/', { replace: true });
      return;
    }

    // If not loading and no user, redirect to login
    if (!isLoading && !user) {
      console.log('Not loading and no user, redirecting to /');
      navigate('/', { replace: true });
    }

    // If user exists but doesn't have required permission, redirect to home
    if (!isLoading && user && requiredPermission.length > 0) {
      const hasPermission = checkPermission(requiredPermission);
      console.log('Permission check:', { hasPermission, requiredPermission });
      if (!hasPermission) {
        console.log('No permission, redirecting to /home');
        navigate('/home', { replace: true });
      }
    }
  }, [isLoading, user, requiredPermission, checkPermission, navigate, checkTokenValidity]);

  // Use the cached token validity result
  if (isValid === false) {
    return <Navigate to="/" replace />;
  }

  if (isLoading) {
    return <Loading />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (requiredPermission.length > 0 && !checkPermission(requiredPermission)) {
    return <Navigate to="/home" replace />;
  }

  return children;
};

export default function App() {
  return (
    <ErrorBoundary>
      <TokenValidationProvider>
        <Suspense fallback={<Loading />}>
          <Routes>
            {/* Public route */}
            <Route path='/' element={<LoginPage />} />
            <Route path="/callback" element={<CallbackPage />} />
            <Route path="/megamenu" element={<MegaMenuPage />} />

            {/* Protected routes - Regular user */}
            <Route
              path='/home'
              element={
                <ProtectedRoute>
                  <LayoutAppComponent />
                </ProtectedRoute>
              }
            >
              <Route index element={<HomePage />} />
              <Route path="users" element={
                <ProtectedRoute requiredPermission={['VIEW_USERS', 'ADMIN']}>
                  <UserList />
                </ProtectedRoute>
              } />
              <Route path="capacidades" element={
                <ProtectedRoute requiredPermission={['MANAGE_CAPACIDADES', 'ADMIN']}>
                  <CapacidadesHandle />
                </ProtectedRoute>
              } />
              <Route path="campanhas" element={
                <ProtectedRoute requiredPermission={['VIEW_CAMPANHAS', 'ADMIN']}>
                  <CampanhaPage />
                </ProtectedRoute>
              } />
              <Route path="lojas" element={
                <ProtectedRoute requiredPermission={['VIEW_LOJAS', 'ADMIN']}>
                  <LojaPage />
                </ProtectedRoute>
              } />
              <Route path="funcoes" element={
                <ProtectedRoute requiredPermission={['VIEW_FUNCOES', 'ADMIN']}>
                  <FuncaoPage />
                </ProtectedRoute>
              } />
              <Route path="metas" element={
                <ProtectedRoute requiredPermission={['VIEW_METAS', 'ADMIN']}>
                  <MetaPage />
                </ProtectedRoute>
              } />
              <Route path="metas-individuais" element={
                <ProtectedRoute requiredPermission={['VIEW_METAS_INDIVIDUAIS', 'ADMIN']}>
                  <MetaIndividualPage />
                </ProtectedRoute>
              } />
              <Route path="tipos-despesas" element={
                <ProtectedRoute requiredPermission={['VIEW_TIPOS_DESPESAS', 'ADMIN', 'GERENCIAR_DESPESAS']}>
                  <TipoDespesaPage />
                </ProtectedRoute>
              } />
              <Route path="categorias-despesas" element={
                <ProtectedRoute requiredPermission={['VIEW_CATEGORIAS_DESPESAS', 'ADMIN', 'GERENCIAR_DESPESAS']}>
                  <CategoriaDespesaPage />
                </ProtectedRoute>
              } />
              <Route path="tipos-pagamentos" element={
                <ProtectedRoute requiredPermission={['VIEW_TIPOS_PAGAMENTOS', 'ADMIN']}>
                  <TipoPagamentoPage />
                </ProtectedRoute>
              } />
              <Route path="categorias-pagamentos" element={
                <ProtectedRoute requiredPermission={['VIEW_CATEGORIAS_PAGAMENTOS', 'ADMIN']}>
                  <CategoriaPagamentoPage />
                </ProtectedRoute>
              } />
              <Route path="pontos-extras" element={
                <ProtectedRoute requiredPermission={['VIEW_PONTOS_EXTRAS', 'ADMIN']}>
                  <PontoExtraPage />
                </ProtectedRoute>
              } />
              <Route path="vendas-corporativas" element={
                <ProtectedRoute requiredPermission={['VIEW_VENDAS_CORPORATIVAS', 'ADMIN']}>
                  <VendaCorporativaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-despesas" element={
                <ProtectedRoute requiredPermission={['VIEW_DESPESAS', 'ADMIN', 'GERENCIAR_DESPESAS']}>
                  <RegistroDespesaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-caixas" element={
                <ProtectedRoute requiredPermission={['VIEW_CAIXAS', 'ADMIN']}>
                  <RegistroCaixaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-caixas-sistema" element={
                <ProtectedRoute requiredPermission={['VIEW_CAIXAS_SISTEMA', 'ADMIN']}>
                  <RegistroCaixaSistemaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-despesas-vcg" element={
                <ProtectedRoute requiredPermission={['VIEW_DESPESAS_VCG', 'ADMIN', 'GERENCIAR_DESPESAS']}>
                  <RegistroDespesaVendaCorporativaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-despesas-pe" element={
                <ProtectedRoute requiredPermission={['VIEW_DESPESAS_PE', 'ADMIN', 'GERENCIAR_DESPESAS']}>
                  <RegistroDespesaPontoExtraPage />
                </ProtectedRoute>
              } />
              
              {/* New routes for Registro Caixa Ponto Extra and Venda Corporativa */}
              <Route path="registros-caixas-pe" element={
                <ProtectedRoute requiredPermission={['VIEW_CAIXAS_PE', 'ADMIN', 'GERENCIAR_CAIXA']}>
                  <RegistroCaixaPontoExtraPage />
                </ProtectedRoute>
              } />
              <Route path="registros-caixas-pe-sistema" element={
                <ProtectedRoute requiredPermission={['VIEW_CAIXAS_PE_SISTEMA', 'ADMIN', 'GERENCIAR_SISTEMA']}>
                  <RegistroCaixaPontoExtraSistemaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-caixas-vcg" element={
                <ProtectedRoute requiredPermission={['VIEW_CAIXAS_VCG', 'ADMIN', 'GERENCIAR_CAIXA']}>
                  <RegistroCaixaVendaCorporativaPage />
                </ProtectedRoute>
              } />
              <Route path="registros-caixas-vcg-sistema" element={
                <ProtectedRoute requiredPermission={['VIEW_CAIXAS_VCG_SISTEMA', 'ADMIN', 'GERENCIAR_SISTEMA']}>
                  <RegistroCaixaVendaCorporativaSistemaPage />
                </ProtectedRoute>
              } />
            </Route>

            {/* Protected routes - Admin only */}
            <Route
              path='/admin'
              element={
                <ProtectedRoute requiredPermission={['ADMIN']}>
                  <LayoutAppComponent />
                </ProtectedRoute>
              }
            >
              <Route index element={<HomePageAdmin />} />
              <Route path="capacidades" element={<CapacidadesHandle />} />
            </Route>

            {/* Catch-all route for 404 */}
            <Route path="*" element={
              <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                  <h1 className="text-4xl font-bold mb-4">404</h1>
                  <p className="text-xl mb-4">Página não encontrada</p>
                  <button
                    onClick={() => window.history.back()}
                    className="btn btn-primary"
                  >
                    Voltar
                  </button>
                </div>
              </div>
            } />
          </Routes>
        </Suspense>

        {/* Global toast container */}
        <Toaster position="top-right" />
      </TokenValidationProvider>
    </ErrorBoundary>
  );
}
