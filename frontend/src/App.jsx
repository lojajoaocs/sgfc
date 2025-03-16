import { Route, Routes } from "react-router-dom"
import LoginPage from "./pages/loginPage/LoginPage"
import HomePageAdmin from "./pages/homePageAdmin/HomePageAdmin"
import HomePage from "./pages/homePage/HomePage"
import LayoutAppComponent from "./components/LayoutApp"
import LayoutAppAdminComponent from "./components/LayoutAppAdmin"
import CapacidadesHandle from "./pages/capacidades/CapacidadesHandle"
import Campanhas from "./pages/campanhas/Campanhas"
import UsersList from "./components/UsersList"

function App() {
  
  return (
    <>
      
        <Routes>
          <Route path='/' element={<LoginPage />} />
          <Route path='/home' element={<LayoutAppComponent/>}>
            <Route index element={<HomePage />} />
            <Route path="/home/users" element={<UsersList/>} />
          </Route>
          <Route path='/admin' element={<LayoutAppComponent/>}>
            <Route index element={<HomePageAdmin />} />
            <Route path="/admin/capacidades" element={<CapacidadesHandle/>} />
            <Route path="/admin/campanhas" element={<Campanhas/>} />
          </Route>
        </Routes>
      
    </>
    
  )
}

export default App
