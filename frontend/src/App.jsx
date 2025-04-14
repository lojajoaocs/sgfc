import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, Navigate, useNavigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Loading from "./components/Loading";
import { usePermissions } from "./hooks/usePermissions";
import VendaCorporativaPage from "./pages/vendasCorporativas/VendaCorporativaPage";
import PontoExtraPage from "./pages/pontosExtras/PontoExtraPage";
import CallbackPage from "./pages/CallbackPage";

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

// Error Boundary Component
const ErrorBoundary = ({ children }) => {
  return (
    <div className="error-boundary">
      {children}
    </div>
  );
};

// Protected route component using usePermissions hook
const ProtectedRoute = ({ children, requiredPermission = [] }) => {
  const { isLoading, user, checkPermission } = usePermissions();
  const navigate = useNavigate();
  
  useEffect(() => {
    // If not loading and no user, redirect to login
    if (!isLoading && !user) {
      navigate('/', { replace: true });
    }
    
    // If user exists but doesn't have required permission, redirect to home
    if (!isLoading && user && requiredPermission.length > 0) {
      const hasPermission = checkPermission(requiredPermission);
      if (!hasPermission) {
        navigate('/home', { replace: true });
      }
    }
  }, [isLoading, user, requiredPermission, checkPermission, navigate]);
  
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
      <Suspense fallback={<Loading />}>
        <Routes>
          {/* Public route */}
          <Route path='/' element={<LoginPage />} />
          <Route path="/callback" element={<CallbackPage />} />
          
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
    </ErrorBoundary>
  );
}

//export default App;