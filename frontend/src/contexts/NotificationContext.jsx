import React, { createContext, useContext, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import useBmnDemoNotifications from '../hooks/useBmnDemoNotifications';
import { IS_BMN_DEMO } from '../lib/demoMode';
import { getDashboardNotifications, markAllDashboardNotificationsRead, markDashboardNotificationRead } from '../services/dashboardService';

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  markAsRead: () => {},
  markAllAsRead: () => {},
  refreshNotifications: () => {}
});
const queryKey = ['dashboard', 'notifications'];
const EMPTY = [];

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const demo = useBmnDemoNotifications();
  const { data, error, refetch } = useQuery({
    queryKey,
    enabled: !!user && !IS_BMN_DEMO,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await getDashboardNotifications();
      const list = res?.data?.notifications;
      return Array.isArray(list) ? list : [];
    },
  });
  const apiNotifications = user && !error ? data ?? EMPTY : EMPTY;
  const notifications = demo.items.length > 0 ? [...demo.items, ...apiNotifications] : apiNotifications;

  useEffect(() => {
    if (error) console.error('Failed to refresh notifications:', error);
  }, [error]);

  const refreshNotifications = useCallback(async () => {
    if (user && !IS_BMN_DEMO) await refetch();
  }, [user, refetch]);

  const markAsRead = (id) => {
    // Notifikasi contoh BMN hanya ada di browser; ID-nya tidak dikirim ke API
    if (demo.isDemo(id)) {
      demo.markAsRead(id);
      return;
    }
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, (prev = EMPTY) => prev.filter(n => n.id !== id));
    markDashboardNotificationRead(id)
      .then(() => queryClient.invalidateQueries({ queryKey, refetchType: 'none' }))
      .catch(() => {});
  };

  const markAllAsRead = () => {
    demo.markAllAsRead();
    if (IS_BMN_DEMO) return;

    const ids = apiNotifications.map(n => n.id);
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, EMPTY);
    markAllDashboardNotificationsRead(ids)
      .then(() => queryClient.invalidateQueries({ queryKey, refetchType: 'none' }))
      .catch(() => {});
  };

  const unreadCount = notifications.reduce((count, n) => (n.read ? count : count + 1), 0);

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllAsRead, refreshNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
