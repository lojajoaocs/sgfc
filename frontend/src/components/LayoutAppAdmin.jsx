import Sidebar from "./SideBar"
//import { useQueryDinamico } from "../hooks/queryDinamico";
import { Outlet } from "react-router-dom";
import Loading from "./Loading";
import { useGet } from "../hooks/customApiQuery";

export default function LayoutAppAdminComponent() {
    //const { data, isLoading } = useQueryDinamico("user/current");
     const { data, isLoading } = useGet('user/current');
    
    return (
    <>
        {   (isLoading) && (
                <Loading/>  
            )
        }
        {
            (!isLoading) && (
                <div className='bg-base-200'>
                    <Sidebar user={data}>
                        <Outlet/>
                    </Sidebar>
                </div>
            )
        }
    </>
    )
}