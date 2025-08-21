import { instance } from '../services/axios';
import { userService } from '../services/userService';
import { capacidades } from './capacidades';
import { hasPermission } from './permission';

export const isUserAdmin = async () => {
    try {
        // Check user's function first (existing logic)
        const userResponse = await instance.get('user/current');
        const codigoFuncao = userResponse?.data?.colaboradores?.[0]?.funcao?.codigo;
        
        if (codigoFuncao === 'ADMIN') {
            return true;
        }

        // Check user's capacity if function is not ADMIN
        const adminResponse = await userService.checkIsAdmin();
        const userCapacidades = adminResponse.data?.user?.capacidades || [];
        const capacidadesArray = capacidades(userCapacidades);
        
        return hasPermission(false, capacidadesArray, 'ADMIN');
    } catch (error) {
        console.error('Error checking admin status:', error);
        return false;
    }
};
