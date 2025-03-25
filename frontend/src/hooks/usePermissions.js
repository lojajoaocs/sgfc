import { useState, useCallback, useEffect } from 'react';
import { userService } from '../services/userService';
import { capacidades } from '../utils/capacidades';
import { hasPermission } from '../utils/permission';

export const usePermissions = () => {
  const [permissionState, setPermissionState] = useState({
    isAdmin: false,
    capacidadesArray: [],
    isLoading: true
  });

  const checkAdminStatus = useCallback(async () => {
    try {
      const response = await userService.checkIsAdmin();
      const isAdmin = response.data?.isAdmin || false;
      const userCapacidades = response.data?.user?.capacidades || [];
      const capacidadesArray = capacidades(userCapacidades);
      
      setPermissionState({
        isAdmin,
        capacidadesArray,
        isLoading: false
      });
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setPermissionState({
        isAdmin: false,
        capacidadesArray: [],
        isLoading: false
      });
    }
  }, []);

  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  const checkPermission = useCallback((requiredPermission = 'ADMIN') => {
    return hasPermission(
      permissionState.isAdmin, 
      permissionState.capacidadesArray, 
      requiredPermission
    );
  }, [permissionState.isAdmin, permissionState.capacidadesArray]);

  return {
    ...permissionState,
    checkPermission
  };
};
