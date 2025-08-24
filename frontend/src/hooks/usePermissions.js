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
      
      setPermissionState({
        isAdmin,
        capacidadesArray,
        isLoading: false,
        user
      });
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setPermissionState({
        isAdmin: false,
        capacidadesArray: [],
        isLoading: false,
        user: null
      });
    }
  }, []);

  useEffect(() => {
    // Listen for login event to avoid redundant API call
    const handleUserLoggedIn = (event) => {
      const user = event.detail;
      const userCapacidades = user?.capacidades || [];
      const capacidadesArray = capacidades(userCapacidades);
      const isAdmin = capacidadesArray.some(cap => cap.nome === 'ADMIN');
      
      setPermissionState({
        isAdmin,
        capacidadesArray,
        isLoading: false,
        user
      });
    };

    window.addEventListener('user-logged-in', handleUserLoggedIn);

    // Initial check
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

    return () => {
      window.removeEventListener('user-logged-in', handleUserLoggedIn);
    };
  }, [checkAdminStatus]);
  
  // Re-check permissions when token changes
  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem('token');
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
