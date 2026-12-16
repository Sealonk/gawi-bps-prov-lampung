import api from '../../lib/axios';
import { encodePayload } from '../../lib/payloadEncoder';

/** API Permohonan Surat Tugas */
export const getPermohonanList = async (params) => (await api.get('/perjalanan-dinas/permohonan', { params })).data;
export const getPermohonanDetail = async (idOrSlug) => (await api.get(`/perjalanan-dinas/permohonan/${idOrSlug}`)).data;
export const createPermohonan = async (data) => (await api.post('/perjalanan-dinas/permohonan', encodePayload(data))).data;
export const updatePermohonan = async (idOrSlug, data) => (await api.put(`/perjalanan-dinas/permohonan/${idOrSlug}`, encodePayload(data))).data;
export const submitPermohonan = async (idOrSlug) => (await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/submit`)).data;
export const approvePermohonan = async (idOrSlug, data = null) =>
  (await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/approve`, data ? encodePayload(data) : undefined)).data;
export const rejectPermohonan = async (idOrSlug, data = null) =>
  (await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/reject`, data ? encodePayload(data) : undefined)).data;
export const deletePermohonan = async (idOrSlug) => (await api.delete(`/perjalanan-dinas/permohonan/${idOrSlug}`)).data;
export const savePermohonanPelaksana = async (idOrSlug, pelaksana) =>
  (await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/pelaksana`, encodePayload({ pelaksana }))).data;
export const createSuratFromPermohonan = async (idOrSlug, data) =>
  (await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/create-surat`, encodePayload(data))).data;
export const downloadPermohonanTemplate = async () =>
  api.get('/perjalanan-dinas/permohonan/template', { responseType: 'blob' });
export const importPermohonan = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return (await api.post('/perjalanan-dinas/permohonan/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};

/** API Surat Tugas & Pelaksana */
export const getSuratTugasList = async (params) => (await api.get('/perjalanan-dinas/surat-tugas', { params })).data;
export const getSuratTugasDetail = async (idOrSlug) => (await api.get(`/perjalanan-dinas/surat-tugas/${idOrSlug}`)).data;
export const getSuratTugasNextNumber = async (params) => (await api.get('/perjalanan-dinas/surat-tugas/last-number', { params })).data;
export const createSuratTugas = async (data) => {
  const isForm = data instanceof FormData;
  const config = isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
  return (await api.post('/perjalanan-dinas/surat-tugas', isForm ? data : encodePayload(data), config)).data;
};
export const updateSuratTugas = async (idOrSlug, data) => {
  const url = `/perjalanan-dinas/surat-tugas/${idOrSlug}`;
  if (data instanceof FormData) {
    return (await api.post(url, data, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }
  return (await api.put(url, encodePayload(data))).data;
};
export const uploadSuratTugasFile = async (idOrSlug, file) => {
  const formData = new FormData();
  formData.append('file_surat_tugas', file);
  return (await api.post(`/perjalanan-dinas/surat-tugas/${idOrSlug}/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const deleteSuratTugas = async (idOrSlug) => (await api.delete(`/perjalanan-dinas/surat-tugas/${idOrSlug}`)).data;
export const generateSuratTugasWord = async (idOrSlug) =>
  api.get(`/perjalanan-dinas/surat-tugas/${idOrSlug}/generate-word`, { responseType: 'blob' });
export const generateSuratTugasPdf = async (slug) =>
  api.get(`/generations/surat-tugas/${slug}/generate-pdf`, { responseType: 'blob' });
export const downloadSuratTugasPdf = async (idOrSlug) =>
  api.get(`/perjalanan-dinas/surat-tugas/${idOrSlug}/download`, { responseType: 'blob' });
export const savePelaksana = async (idOrSlug, pelaksana) =>
  (await api.post(`/perjalanan-dinas/surat-tugas/${idOrSlug}/pelaksana`, encodePayload({ pelaksana }))).data;
export const updatePelaksanaStatus = async (id, data) => (await api.put(`/perjalanan-dinas/pelaksana/${id}`, encodePayload(data))).data;
export const updatePelaksanaSpd = async (id, data) => (await api.put(`/perjalanan-dinas/pelaksana/${id}/spd`, encodePayload(data))).data;
export const deletePelaksana = async (id) => (await api.delete(`/perjalanan-dinas/pelaksana/${id}`)).data;
export const exportSuratTugas = async (columns) =>
  api.post('/perjalanan-dinas/surat-tugas/export', { columns }, { responseType: 'blob' });
export const importSuratTugas = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return (await api.post('/perjalanan-dinas/surat-tugas/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const downloadSuratTugasTemplate = async () =>
  api.get('/perjalanan-dinas/surat-tugas/template', { responseType: 'blob' });
