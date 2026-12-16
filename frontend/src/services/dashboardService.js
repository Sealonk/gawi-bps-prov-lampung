import api from '../lib/axios';

export const getDashboardStats = async () => {
  const response = await api.get('/dashboard/stats');
  return response.data;
};

export const getDashboardChart = async (year) => {
  const response = await api.get('/dashboard/chart', { params: { year } });
  return response.data;
};

export const getRapatToday = async () => {
  const response = await api.get('/dashboard/rapat-today');
  return response.data;
};

export const getTravelToday = async () => {
  const response = await api.get('/dashboard/travel-today');
  return response.data;
};

export const getDashboardNotifications = async () => {
  const response = await api.get('/dashboard/notifications');
  return response.data;
};

export const markDashboardNotificationRead = async (id) => {
  const response = await api.post('/dashboard/notifications/read', { id });
  return response.data;
};

export const markAllDashboardNotificationsRead = async (ids) => {
  const response = await api.post('/dashboard/notifications/read-all', { ids });
  return response.data;
};
