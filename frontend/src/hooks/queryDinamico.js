import { useQuery } from "@tanstack/react-query";
import { instance } from "../services/axios";

export async function fetchDinamico({queryKey}){ 
    //console.log('QueryKey',queryKey)
    const route = queryKey[1];
    const response = await instance.get(route)
    //console.log('fecth response data data',response.data)
    return response.data;
}

export function useQueryDinamico(route) {
    //console.log('route',route)
    const routeName = route.replace(/\//g, '-');
    return useQuery({
        queryFn: fetchDinamico,
        queryKey: [routeName, route], // Passamos o route como parâmetro
        enabled: !!route, // Só executa a query se userId for válido
    });
};