import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import PageLoading from '../ui/PageLoading';

const RoleRoute = ({ allowed = 'all', excluded = [], redirectPath = '/' }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoading visible={true} message="Memeriksa hak akses..." />;
  }

  if (!checkRole(user, allowed, excluded)) {
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
};

export default RoleRoute;