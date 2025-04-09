import { Route, Routes } from "react-router-dom"
import {LoginPage} from "./pages/loginPage/LoginPage"
import HomePageAdmin from "./pages/homePageAdmin/HomePageAdmin"
import HomePage from "./pages/homePage/HomePage"
import LayoutAppComponent from "./components/LayoutApp"
import LayoutAppAdminComponent from "./components/LayoutAppAdmin"
import UserList from "./pages/usuarios/UsersList"
import CapacidadesHandle from "./pages/capacidades/CapacidadesHandle"
import CampanhaPage from "./pages/campanhas/CampanhaPage"
import LojaPage from "./pages/lojas/LojaPage"
import FuncaoPage from "./pages/funcoes/FuncaoPage"
import MetaPage from "./pages/metas/MetaPage"
import MetaIndividualPage from "./pages/metasIndividuais/MetaIndividualPage"
import TipoDespesaPage from "./pages/tiposDespesas/TipoDespesaPage"
import CategoriaDespesaPage from "./pages/categoriasDespesas/CategoriaDespesaPage"
import TipoPagamentoPage from "./pages/tiposPagamentos/TipoPagamentoPage"
import CategoriaPagamentoPage from "./pages/categoriasPagamentos/CategoriaPagamentoPage"
import RegistroDespesaPage from "./pages/registrosDespesa/RegistroDespesaPage"
import RegistroCaixaPage from "./pages/registrosCaixa/RegistroCaixaPage"
import RegistroCaixaSistemaPage from "./pages/registrosCaixa/RegistroCaixaSistemaPage"

function App() {
  
  return (
    <>
      
        <Routes>
          <Route path='/' element={<LoginPage />} />
          <Route path='/home' element={<LayoutAppComponent/>}>
            <Route index element={<HomePage />} />
            <Route path="/home/users" element={<UserList/>} />
            <Route path="/home/capacidades" element={<CapacidadesHandle/>} />
            <Route path="/home/campanhas" element={<CampanhaPage/>} />
            <Route path="/home/lojas" element={<LojaPage/>} />
            <Route path="/home/funcoes" element={<FuncaoPage/>} />
            <Route path="/home/metas" element={<MetaPage/>} />
            <Route path="/home/metas-individuais" element={<MetaIndividualPage/>} />
            <Route path="/home/tipos-despesas" element={<TipoDespesaPage/>} />
            <Route path="/home/categorias-despesas" element={<CategoriaDespesaPage/>} />
            <Route path="/home/tipos-pagamentos" element={<TipoPagamentoPage/>} />
            <Route path="/home/categorias-pagamentos" element={<CategoriaPagamentoPage/>} />
            <Route path="/home/registros-despesas" element={<RegistroDespesaPage/>} />
            <Route path="/home/registros-caixas" element={<RegistroCaixaPage/>} />
            <Route path="/home/registros-caixas-sistema" element={<RegistroCaixaSistemaPage/>} />
          </Route>
          <Route path='/admin' element={<LayoutAppComponent/>}>
            <Route index element={<HomePageAdmin />} />
            <Route path="/admin/capacidades" element={<CapacidadesHandle/>} />
            
          </Route>
        </Routes>
      
    </>
    
  )
}

export default App
