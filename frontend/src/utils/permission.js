export const hasPermission = (isAdmin, capacidadesArray, requiredPermission = 'ADMIN') => {
    return isAdmin || capacidadesArray.includes(requiredPermission);
  };
  