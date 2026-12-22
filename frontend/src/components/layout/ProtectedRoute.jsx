import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import PageLoading from '../ui/PageLoading';
import { IS_BMN_DEMO } from '../../lib/demoMode';

const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuth();
  const { pathname } = useLocation();

  if (loading) {
    return <PageLoading visible={true} message="Memeriksa autentikasi..." />;
  }

  // Mode demo hanya menyediakan data BMN, jadi halaman lain dialihkan ke modul BMN
  if (IS_BMN_DEMO && !/^\/bmn(\/|$)/.test(pathname)) {
    return <Navigate to="/bmn/monitoring" replace />;
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
