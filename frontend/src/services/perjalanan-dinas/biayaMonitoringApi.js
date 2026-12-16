import api from '../../lib/axios';
import { encodePayload } from '../../lib/payloadEncoder';

/** API Tindak Lanjut */
export const getTindakLanjutList = async (params) => (await api.get('/perjalanan-dinas/tindak-lanjut', { params })).data;
export const getTindakLanjutDetail = async (idOrSlug) => (await api.get(`/perjalanan-dinas/tindak-lanjut/${idOrSlug}`)).data;
export const createTindakLanjut = async (data) => {
  const isForm = data instanceof FormData;
  const config = isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
  return (await api.post('/perjalanan-dinas/tindak-lanjut', isForm ? data : encodePayload(data), config)).data;
};
export const updateTindakLanjut = async (idOrSlug, data) => {
  const isForm = data instanceof FormData;
  const config = isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
  return (await api.put(`/perjalanan-dinas/tindak-lanjut/${idOrSlug}`, data, config)).data;
};
export const deleteTindakLanjut = async (idOrSlug) => (await api.delete(`/perjalanan-dinas/tindak-lanjut/${idOrSlug}`)).data;
export const exportTindakLanjut = async (columns) =>
  api.post('/perjalanan-dinas/tindak-lanjut/export', encodePayload({ columns }), { responseType: 'blob' });
export const importTindakLanjut = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return (await api.post('/perjalanan-dinas/tindak-lanjut/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};

/** API Rincian Biaya & Kwitansi */
export const getRincianBiayaList = async (params) => (await api.get('/perjalanan-dinas/rincian-biaya', { params })).data;
export const getRincianBiayaDetail = async (idOrSlug) => (await api.get(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`)).data;
export const createRincianBiaya = async (data) => {
  if (data instanceof FormData) {
    return (await api.post('/perjalanan-dinas/rincian-biaya', data, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }
  return (await api.post('/perjalanan-dinas/rincian-biaya', encodePayload(data))).data;
};
export const updateRincianBiaya = async (idOrSlug, data) => {
  if (data instanceof FormData) {
    return (await api.post(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`, data, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }
  return (await api.put(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`, encodePayload(data))).data;
};
export const deleteRincianBiaya = async (idOrSlug) => (await api.delete(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`)).data;
export const exportRincianBiaya = async (columns) =>
  api.post('/perjalanan-dinas/rincian-biaya/export', encodePayload({ columns }), { responseType: 'blob' });
export const importRincianBiaya = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return (await api.post('/perjalanan-dinas/rincian-biaya/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const downloadKwitansiWord = async (laporanIdOrSlug) =>
  api.get(`/perjalanan-dinas/laporan/${laporanIdOrSlug}/download-kwitansi`, { responseType: 'blob' });
export const uploadKwitansiPdf = async (laporanIdOrSlug, file) => {
  const formData = new FormData();
  formData.append('file_kwitansi', file);
  return (await api.post(`/perjalanan-dinas/laporan/${laporanIdOrSlug}/upload-kwitansi`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const generateRincianBiayaKwitansiPdf = async (slug, params = {}) =>
  api.get(`/generations/rincian-biaya/${slug}/generate-pdf`, { params, responseType: 'blob' });

/** API Monitoring & Rekapitulasi Perjalanan Dinas */
export const getMonitoringKalender = async (params) => (await api.get('/perjalanan-dinas/monitoring/kalender', { params })).data;
export const getMonitoringMatriks = async (params) => (await api.get('/perjalanan-dinas/monitoring/matriks', { params })).data;
export const getMonitoringDetailList = async (params) => (await api.get('/perjalanan-dinas/monitoring/detail', { params })).data;
export const getRekapitulasiByAkun = async (params) => (await api.get('/perjalanan-dinas/rekapitulasi/by-akun', { params })).data;
export const downloadRekapitulasiByAkunZip = async (params) =>
  api.get('/perjalanan-dinas/rekapitulasi/by-akun/download-zip', { params, responseType: 'blob' });
export const getRekapitulasiByPegawai = async (params) => (await api.get('/perjalanan-dinas/rekapitulasi/by-pegawai', { params })).data;
export const getRekapitulasiByPegawaiDetail = async (params) => (await api.get('/perjalanan-dinas/rekapitulasi/by-pegawai-detail', { params })).data;
export const exportRekapitulasiByAkun = async (params) =>
  api.get('/perjalanan-dinas/rekapitulasi/by-akun/export', { params, responseType: 'blob' });
export const exportRekapitulasiByPegawai = async (params) =>
  api.get('/perjalanan-dinas/rekapitulasi/by-pegawai/export', { params, responseType: 'blob' });
