import { Route, Routes } from "react-router-dom"
import LoginPage from "./pages/loginPage/LoginPage"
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
