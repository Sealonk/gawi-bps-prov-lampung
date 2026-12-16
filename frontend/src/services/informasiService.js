import api from '../lib/axios';

// CRUD
export const getInformasiList = (params = {}) => api.get('/master/informasi', { params });
export const getInformasiDetail = (id) => api.get(`/master/informasi/${id}`);
export const createInformasi = (data) => api.post('/master/informasi', data);
export const updateInformasi = (id, data) => api.put(`/master/informasi/${id}`, data);
export const deleteInformasi = (id) => api.delete(`/master/informasi/${id}`);

// Approval workflow
export const submitInformasi = (id) => api.post(`/master/informasi/${id}/submit`);
export const approveInformasi = (id, data = {}) => api.post(`/master/informasi/${id}/approve`, data);
export const rejectInformasi = (id, data) => api.post(`/master/informasi/${id}/reject`, data);
export const publishInformasi = (id) => api.post(`/master/informasi/${id}/publish`);

// Lookup & Active popup
export const getInformasiLookup = () => api.get('/master/informasi/lookup');
export const informasiAktifKey = ['informasi', 'aktif'];
export const getInformasiAktif = () => api.get('/master/informasi/aktif');
