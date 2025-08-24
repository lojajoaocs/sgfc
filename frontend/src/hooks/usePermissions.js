import { useState, useCallback, useEffect } from 'react';
import { userService } from '../services/userService';
import { capacidades } from '../utils/capacidades';
import { hasPermission } from '../utils/permission';

export const usePermissions = () => {
  const [permissionState, setPermissionState] = useState({
    isAdmin: false,
    capacidadesArray: [],
    isLoading: true,
    user: null
  });

  const checkAdminStatus = useCallback(async () => {
    try {
      const response = await userService.checkIsAdmin();
      const isAdmin = response.data?.isAdmin || false;
      const user = response.data?.user || null;
      const userCapacidades = response.data?.user?.capacidades || [];
      const capacidadesArray = capacidades(userCapacidades);
      
      console.log('usePermissions: Admin check completed:', { isAdmin, user: !!user });
      
      setPermissionState({
        isAdmin,
        capacidadesArray,
        isLoading: false,
        user
      });
    } catch (error) {
      console.error('Failed to check admin status:', error);
      console.log('usePermissions: Setting user to null due to error');
      setPermissionState({
        isAdmin: false,
        capacidadesArray: [],
        isLoading: false,
        user: null
      });
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      checkAdminStatus();
    } else {
      setPermissionState({
        isAdmin: false,
        capacidadesArray: [],
        isLoading: false,
        user: null
      });
    }
  }, [checkAdminStatus]);
  
  // Re-check permissions when token changes
  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem('token');
      console.log('usePermissions: Storage change detected, token exists:', !!token);
      if (token) {
        checkAdminStatus();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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
