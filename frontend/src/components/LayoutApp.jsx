import Sidebar from "./SideBar"
import { Outlet } from "react-router-dom";
import Loading from "./Loading";
import { useCurrentUser } from "../hooks/useUserData";

export default function LayoutAppComponent () {
        const { user: data, isLoading } = useCurrentUser();
        //console.log('Data Layout',data)
    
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
};