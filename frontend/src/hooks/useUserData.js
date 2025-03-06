import { useQuery } from "@tanstack/react-query";
import { instance } from "../services/axios";
import UserModal from './../components/modal/UserModal';

export async function fetchData(){ 
    const response = await instance.get('user/current')
    //console.log('fecth response data data',response.data)
    return response.data;
}

export function useUserData () {
    const query =  useQuery({
        queryFn: fetchData,
        queryKey:['user-data']
    })
    return {
        ...query,
        data:query.data,
    }
    
};