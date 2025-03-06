/* eslint-disable react-hooks/rules-of-hooks */
import { useQueryDinamico } from "../hooks/queryDinamico.js";
import { instance } from "./axios";

export const getfuncao = async () => {
    try {
        const response = await instance.get('user/current');
        return response?.data?.colaboradores[0]?.funcao?.codigo || "";
    } catch (error) {
        console.error(error);
        throw error;
    }
}
export const getFuncao2 = () => {
    //const token = get(response.data.token,'token');
    //const { data, error, isLoading } = useQueryDinamico(`user/profile/${userId}`)
    const { data, error, isError } = useQueryDinamico('user/current');
    if (isError) {
        return error;
    }
    console.log('getFuncao', data)
    return data;
}

