import Sidebar from "./SideBar"
import { useQueryDinamico } from "../hooks/queryDinamico";
import { Outlet } from "react-router-dom";
import Loading from "./Loading";

/* export default function LayoutAppComponent ({ children }) {
    const { data, error, isLoading } = useQueryDinamico("user/current"); */
export default function LayoutAppComponent () {
        const { data, isLoading } = useQueryDinamico("user/current");
    
    return (
    <>
        {   (isLoading === true) && (
                <Loading/>
            )
        }
        {
            (isLoading === false) && (
                <div className='bg-base-200'>
                    <Sidebar user={data}>
                       <Outlet/>
                    </Sidebar>
                </div>
            )
        }
    </>
    )
};