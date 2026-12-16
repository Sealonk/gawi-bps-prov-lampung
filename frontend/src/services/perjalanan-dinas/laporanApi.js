import api from '../../lib/axios';
import { encodePayload } from '../../lib/payloadEncoder';

/** API Laporan Perjalanan Dinas & Surat Pernyataan */
export const getEligibleSuratTugasForLaporan = async (params) =>
  (await api.get('/perjalanan-dinas/laporan/eligible/surat-tugas', { params })).data;
export const getLaporanList = async (params) => (await api.get('/perjalanan-dinas/laporan', { params })).data;

export const getLaporanDetail = async (idOrSlug) => {
  const response = await api.get(`/perjalanan-dinas/laporan/${idOrSlug}`);
  const payload = response.data || {};
  if (payload && typeof payload === 'object' && payload.data) {
    const core = payload.data;
    const extraPelaksanas = Array.isArray(payload.pelaksanas) ? payload.pelaksanas : [];
    return {
      ...core,
      pelaksanas: extraPelaksanas.length ? extraPelaksanas : Array.isArray(core.pelaksanas) ? core.pelaksanas : []
    };
  }
  return payload;
};

export const createLaporan = async (data) => {
  const isForm = data instanceof FormData;
  const config = isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
  return (await api.post('/perjalanan-dinas/laporan', isForm ? data : encodePayload(data), config)).data;
};

export const updateLaporan = async (idOrSlug, data) => {
  if (data instanceof FormData) {
    data.append('_method', 'PUT');
    return (await api.post(`/perjalanan-dinas/laporan/${idOrSlug}`, data, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }
  return (await api.put(`/perjalanan-dinas/laporan/${idOrSlug}`, encodePayload(data))).data;
};

export const deleteLaporan = async (idOrSlug) => (await api.delete(`/perjalanan-dinas/laporan/${idOrSlug}`)).data;
export const exportLaporan = async (columns) =>
  api.post('/perjalanan-dinas/laporan/export', encodePayload({ columns }), { responseType: 'blob' });
export const approveLaporan = async (idOrSlug) => (await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/approve`)).data;
export const unapproveLaporan = async (idOrSlug) => (await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/unapprove`)).data;
export const rejectLaporan = async (idOrSlug, catatan) => (await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/reject`, { catatan })).data;
export const finishLaporan = async (idOrSlug) => (await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/finish`)).data;
export const generateLaporanWord = async (idOrSlug) =>
  api.get(`/perjalanan-dinas/laporan/${idOrSlug}/generate`, { responseType: 'blob' });
export const generateLaporanPdf = async (slug) =>
  api.get(`/perjalanan-dinas/laporan/${slug}/generate-pdf`, { responseType: 'blob' });
export const generateSuratPernyataanTidakMenginapHotel = async (payload) =>
  api.post('/perjalanan-dinas/surat-pernyataan/penginapan-30/generate', encodePayload(payload), { responseType: 'blob' });
export const generateSuratPernyataanTidakMenggunakanKendaraanDinas = async (payload) =>
  api.post('/perjalanan-dinas/surat-pernyataan/tidak-menggunakan-kendaraan-dinas/generate', encodePayload(payload), { responseType: 'blob' });
export const importLaporan = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return (await api.post('/perjalanan-dinas/laporan/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const uploadLaporanFile = async (idOrSlug, file) => {
  const formData = new FormData();
  formData.append('file_laporan', file);
  return (await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const downloadLaporanFile = async (idOrSlug) =>
  api.get(`/perjalanan-dinas/laporan/${idOrSlug}/download`, { responseType: 'blob' });
