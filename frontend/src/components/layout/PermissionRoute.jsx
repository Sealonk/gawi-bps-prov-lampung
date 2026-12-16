import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import PageLoading from '../ui/PageLoading';

const PermissionRoute = ({ permission, redirectPath = '/' }) => {
  const { hasPermission, loading } = useAuth();

  if (loading) {
    return <PageLoading visible={true} message="Memeriksa perizinan..." />;
  }

  if (!hasPermission(permission)) {
    // Optional: Show a toast or alert before redirecting
    // showAlert.error('Anda tidak memiliki akses ke halaman tersebut.'); 
    // Commented out to avoid double alerts or flash of content
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
};

export default PermissionRoute;
