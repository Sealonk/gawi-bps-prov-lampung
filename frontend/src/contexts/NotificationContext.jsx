import React, { createContext, useContext, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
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
  const { data, error, refetch } = useQuery({
    queryKey,
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await getDashboardNotifications();
      const list = res?.data?.notifications;
      return Array.isArray(list) ? list : [];
    },
  });
  const notifications = user && !error ? data ?? EMPTY : EMPTY;

  useEffect(() => {
    if (error) console.error('Failed to refresh notifications:', error);
  }, [error]);

  const refreshNotifications = useCallback(async () => {
    if (user) await refetch();
  }, [user, refetch]);

  const markAsRead = (id) => {
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, (prev = EMPTY) => prev.filter(n => n.id !== id));
    markDashboardNotificationRead(id)
      .then(() => queryClient.invalidateQueries({ queryKey, refetchType: 'none' }))
      .catch(() => {});
  };

  const markAllAsRead = () => {
    const ids = notifications.map(n => n.id);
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
