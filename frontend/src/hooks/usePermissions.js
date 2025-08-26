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
  const [dataFromEvent, setDataFromEvent] = useState(false);

  const checkAdminStatus = useCallback(async () => {
    try {
      //console.log('usePermissions - checkAdminStatus called');
      const response = await userService.checkIsAdmin();
      const isAdmin = response.data?.isAdmin || false;
      const user = response.data?.user || null;
      const userCapacidades = response.data?.user?.capacidades || [];
      //console.log('Raw userCapacidades:', userCapacidades);
      const capacidadesArray = capacidades(userCapacidades);
      
      /*-console.log('usePermissions - checkAdminStatus result:', { 
        user: !!user, 
        userId: user?.id,
        isAdmin, 
        capacidadesArray: capacidadesArray,
        rawCapacidades: userCapacidades
      });*/
      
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
      const loginData = event.detail;
      
      // Handle different data structures (backward compatibility)
      const user = loginData.user || loginData;
      const isAdmin = loginData.isAdmin !== undefined ? loginData.isAdmin : 
        (user?.capacidades?.some(cap => cap.codigo === 'ADMIN') || false);
      const userCapacidades = user?.capacidades || [];
      const capacidadesArray = capacidades(userCapacidades);
      
      /*console.log('usePermissions - handleUserLoggedIn:', { 
        user: !!user, 
        userId: user?.id,
        isAdmin, 
        capacidadesArray: capacidadesArray
      });*/
      
      setDataFromEvent(true);
      setPermissionState({
        isAdmin,
        capacidadesArray,
        isLoading: false,
        user
      });
    };

    window.addEventListener('user-logged-in', handleUserLoggedIn);

    // Initial check - only if we haven't received data from login event
    const token = localStorage.getItem('token');
    if (token && !dataFromEvent) {
      checkAdminStatus();
    } else if (!token) {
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
  }, [checkAdminStatus, dataFromEvent]);
  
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
