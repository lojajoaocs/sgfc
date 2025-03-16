import Sidebar from "./SideBar"
//import { useQueryDinamico } from "../hooks/queryDinamico";
import { Outlet } from "react-router-dom";
import Loading from "./Loading";
import { useGet } from "../hooks/customApiQuery";
//import { useState } from "react";

/* export default function LayoutAppComponent ({ children }) {
    const { data, error, isLoading } = useQueryDinamico("user/current"); */
export default function LayoutAppComponent () {
        //const { data, isLoading } = useQueryDinamico("user/current");
       
        const { data, isLoading } = useGet('user/current');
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