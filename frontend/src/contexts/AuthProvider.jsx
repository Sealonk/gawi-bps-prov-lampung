import React, { useState, useEffect, useCallback } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import api from '../lib/axios';
import { AuthContext } from './AuthContext';
import { ROLES, SUPERADMIN_EXACT_ROLES } from '../constants/roles';
import { BMN_DEMO_USER, IS_BMN_DEMO } from '../lib/demoMode';

const SessionQueryProvider = ({ children }) => {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
    },
  }));

  useEffect(() => () => queryClient.clear(), [queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(IS_BMN_DEMO ? BMN_DEMO_USER : null);
  const [loading, setLoading] = useState(!IS_BMN_DEMO);

  useEffect(() => {
    // Mode demo BMN memakai pengguna simulasi, jadi sesi tidak diperiksa ke backend
    if (IS_BMN_DEMO) return;

    const checkAuth = async () => {
      const token = localStorage.getItem('token');

      // Halaman publik (scan QR) tidak butuh sesi: lewati pemeriksaan agar tidak
      // memicu peringatan "sesi berakhir" jika browser punya token lama.
      if (/\/(aktivitas-public|laporan-public)\//.test(window.location.pathname)) {
        setLoading(false);
        return;
      }

      // Validate token exists and isn't a string literal "null"
      if (token && token !== 'null' && token !== 'undefined' && window.location.pathname !== '/login') {
        try {
          const response = await api.get('/auth/profil');
          setUser(response.data.user);
        } catch (error) {
          // If 401, clear token. Interceptor will handle the alert if needed.
          if (error.response?.status === 401) {
            localStorage.removeItem('token');
            setUser(null);
          } else {
            console.error('Session check failed', error);
          }
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });

      const data = response.data;
      const accessToken = data.access_token || data.token;
      const userData = data.user;

      if (!accessToken) {
        throw new Error('Token not found in response');
      }

      localStorage.setItem('token', accessToken);
      setUser(userData);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please check your credentials.'
      };
    }
  }, []);

  const logout = useCallback(async () => {
    if (IS_BMN_DEMO) return;
    try {
      await api.post('/auth/logout');
    } catch (error) {
      if (error.response?.status !== 401) {
        console.error('Logout error', error);
      }
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('gawi_notifications_read');
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback((permissionName) => {
    if (!user) return false;
    if (user.roles?.some(r => SUPERADMIN_EXACT_ROLES.includes(r.name))) return true;

    const roleNames = Array.isArray(user.roles) ? user.roles.map(r => r.name).filter(Boolean) : [];
    if (roleNames.includes(ROLES.PERJADIN_OPERATOR_KEUANGAN) &&
        ['master.pegawai.create', 'master.mitra.create'].includes(permissionName)) {
      return true;
    }

    if (user.permissions && Array.isArray(user.permissions)) {
      if (user.permissions.includes(permissionName)) return true;
    }

    if (user.roles && Array.isArray(user.roles)) {
      for (const role of user.roles) {
        if (role.permissions && Array.isArray(role.permissions)) {
          if (role.permissions.some(p => p.name === permissionName)) return true;
        }
      }
    }

    return false;
  }, [user]);

  const hasRole = useCallback((roleName) => {
    if (!user || !user.roles) return false;
    return user.roles.some(r => r.name === roleName);
  }, [user]);

  const contextValue = React.useMemo(() => ({
    user,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
    hasPermission,
    hasRole
  }), [user, loading, login, logout, hasPermission, hasRole]);

  return (
    <AuthContext.Provider value={contextValue}>
      {!loading && (
        <SessionQueryProvider key={user ? `user:${user.id}` : 'guest'}>
          {children}
        </SessionQueryProvider>
      )}
    </AuthContext.Provider>
  );
};

export default AuthProvider;

