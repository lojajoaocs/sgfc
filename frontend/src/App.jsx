import { Route, Routes } from "react-router-dom"
import LoginPage from "./pages/loginPage/LoginPage"
import HomePageAdmin from "./pages/homePageAdmin/HomePageAdmin"
import HomePage from "./pages/homePage/HomePage"
import LayoutAppComponent from "./components/LayoutApp"
import LayoutAppAdminComponent from "./components/LayoutAppAdmin"
import UserList from "./pages/user/UsersList"
import { ToastProvider } from "./context/ToastContext"

function App() {
  

  return (
    <>
      
        <Routes>
          <Route path='/' element={<LoginPage />} />
          <Route path='/home' element={<LayoutAppComponent/>}>
            <Route index element={<HomePage />} />
            <Route path="/home/users" element={<UserList/>} />
          </Route>
          <Route path='/admin' element={<LayoutAppAdminComponent/>}>
            <Route index element={<HomePageAdmin />} />
          </Route>
        </Routes>
      
    </>
    
  )
}

export default App
