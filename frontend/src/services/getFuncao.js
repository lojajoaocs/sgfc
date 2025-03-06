import { useQueryDinamico } from "../hooks/queryDinamico";
import { instance } from "./axios";
import { get } from "./getsetCrypto";

export const getfuncao = async () =>{
    //const response = await instance.post(`auth/${endpoint}`,formData);
try {
    const response = await instance.get('user/current');
    return response?.data?.funcao?.codigo;
} catch (error) {
    next(error);
}
    
}

export const getfuncao2 = () =>{
    //const token = get(response.data.token,'token');
    //const { data, error, isLoading } = useQueryDinamico(`user/profile/${userId}`)
    const { data, error, isError, isLoading } = useQueryDinamico('user/current');
    if (isError) {
        return error;
    }
    console.log('getFuncao', data)
    return data;
}

