import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getRapatBookings = async (params) => {
  const response = await api.get('/rapat/bookings', { params });
  return response.data;
};

export const getRapatBooking = async (id) => {
  const response = await api.get(`/rapat/bookings/${id}`);
  return response.data;
};

export const createRapatBooking = async (data) => {
  const response = await api.post('/rapat/bookings', encodePayload(data));
  return response.data;
};

export const updateRapatBooking = async (id, data) => {
  const response = await api.put(`/rapat/bookings/${id}`, encodePayload(data));
  return response.data;
};

export const deleteRapatBooking = async (id) => {
  const response = await api.delete(`/rapat/bookings/${id}`);
  return response.data;
};

export const verifyRapatBooking = async (id, data) => {
  const response = await api.post(`/rapat/bookings/${id}/verify`, encodePayload(data));
  return response.data;
};

export const submitRapatBooking = async (id, formData) => {
  const response = await api.post(`/rapat/bookings/${id}/submit`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const saveDraftRapatBooking = async (id, formData) => {
  const response = await api.post(`/rapat/bookings/${id}/save-draft`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const downloadAllRapatDocuments = async (id) => {
  const response = await api.get(`/rapat/bookings/${id}/download-all`, {
    responseType: 'blob'
  });
  return response;
};

// Room endpoints
export const getRapatRooms = async (params) => {
  const response = await api.get('/rapat/rooms', { params });
  return response.data;
};

export const getZoomAccounts = async (params) => {
  const response = await api.get('/master/akun-zoom', { params });
  return response.data;
};

export const createRapatRoom = async (data) => {
  const response = await api.post('/rapat/rooms', encodePayload(data));
  return response.data;
};

export const updateRapatRoom = async (id, data) => {
  const response = await api.put(`/rapat/rooms/${id}`, encodePayload(data));
  return response.data;
};

export const deleteRapatRoom = async (id) => {
  const response = await api.delete(`/rapat/rooms/${id}`);
  return response.data;
};

export const exportRapatRooms = async (params) => {
  const response = await api.get('/rapat/rooms/export', {
    params,
    responseType: 'blob'
  });
  return response;
};

export const importRapatRooms = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/rapat/rooms/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

// Kalender
export const getRapatKalender = async (params) => {
  const response = await api.get('/rapat/bookings/kalender', { params });
  return response.data;
};

// Monitoring
export const getRapatMonitoringStats = async (params) => {
  const response = await api.get('/rapat/monitoring/stats', { params });
  return response.data;
};

export const getRapatMonitoringChart = async (params) => {
  const response = await api.get('/rapat/monitoring/chart', { params });
  return response.data;
};

export const getRapatMonitoringTindakLanjut = async (params) => {
  const response = await api.get('/rapat/monitoring/tindak-lanjut', { params });
  return response.data;
};

// Tindak Lanjut
export const getRapatTindakLanjut = async (params) => {
  const response = await api.get('/rapat/tindak-lanjut', { params });
  return response.data;
};

export const exportRapatTindakLanjut = async (params) => {
  const response = await api.get('/rapat/tindak-lanjut/export', {
    params,
    responseType: 'blob',
  });
  return response;
};

export const getRapatTindakLanjutById = async (id) => {
  const response = await api.get(`/rapat/tindak-lanjut/${id}`);
  return response.data;
};

export const createRapatTindakLanjut = async (data) => {
  const response = await api.post('/rapat/tindak-lanjut', encodePayload(data));
  return response.data;
};

export const updateRapatTindakLanjut = async (id, data) => {
  const response = await api.put(`/rapat/tindak-lanjut/${id}`, encodePayload(data));
  return response.data;
};

export const deleteRapatTindakLanjut = async (id) => {
  const response = await api.delete(`/rapat/tindak-lanjut/${id}`);
  return response.data;
};

// Rekapitulasi
export const getRapatRekap = async (params) => {
  const response = await api.get('/rapat/rekapitulasi', { params });
  return response.data;
};

export const getRapatRekapAllSatker = async (params) => {
  const response = await api.get('/rapat/rekapitulasi/all-satker', { params });
  return response.data;
};
