import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { usePermissions } from '../hooks/usePermissions';
import Loading from './Loading';

const ProtectedRoute = ({ children, permissions = [] }) => {
  const { isLoading, isAuthenticated, checkPermission } = usePermissions();
  const location = useLocation();

  // Show loading while checking authentication
  if (isLoading) {
    return <Loading />;
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // If permissions are specified, check if user has any of them
  if (permissions.length > 0 && !checkPermission(permissions)) {
    // User is authenticated but doesn't have the required permissions
    // Redirect to home or a "not authorized" page
    return <Navigate to="/home" replace />;
  }

  // User is authenticated and has the required permissions
  return children;
};

export default ProtectedRoute;
