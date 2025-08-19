import { useQuery } from "@tanstack/react-query";
import { instance } from "../services/axios";

export async function fetchCurrentUser(){ 
    const response = await instance.get('user/current')
    return response.data;
}

export function useCurrentUser() {
    const query = useQuery({
        queryFn: fetchCurrentUser,
        queryKey: ['user', 'current'],
        staleTime: 5 * 60 * 1000, // 5 minutes
        retry: 2
    })
    return {
        ...query,
        user: query.data,
    }
}

// Legacy alias for backward compatibility
export const useUserData = useCurrentUser;