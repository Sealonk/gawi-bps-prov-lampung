import api from '../lib/axios';

const MULTIPART_HEADERS = { 'Content-Type': 'multipart/form-data' };

export const triggerBlobDownload = (blobData, filename, mimeType = 'application/octet-stream') => {
  const blob = blobData instanceof Blob ? blobData : new Blob([blobData], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ==========================================
// 1. BMN Barang (Monitoring & Master Aset)
// ==========================================

export const getBmnBarangs = async (params) => {
  const response = await api.get('/bmn/barangs', { params });
  return response.data;
};

export const getBmnBarangSummary = async (params) => {
  const response = await api.get('/bmn/barangs/summary', { params });
  return response.data;
};

export const getBmnBarang = async (id) => {
  const response = await api.get(`/bmn/barangs/${id}`);
  return response.data;
};

export const createBmnBarang = async (formData) => {
  const isFormData = formData instanceof FormData;
  const response = await api.post('/bmn/barangs', formData, {
    headers: isFormData ? MULTIPART_HEADERS : undefined,
  });
  return response.data;
};

export const updateBmnBarang = async (id, data) => {
  if (data instanceof FormData) {
    if (!data.has('_method')) {
      data.append('_method', 'PUT');
    }
    const response = await api.post(`/bmn/barangs/${id}`, data, {
      headers: MULTIPART_HEADERS,
    });
    return response.data;
  }
  const response = await api.put(`/bmn/barangs/${id}`, data);
  return response.data;
};

export const deleteBmnBarang = async (id) => {
  const response = await api.delete(`/bmn/barangs/${id}`);
  return response.data;
};

export const exportBmnBarangs = async (params) => {
  return api.get('/bmn/barangs/export', { params, responseType: 'blob' });
};

export const checkBmnClearance = async (params) => {
  const response = await api.get('/bmn/barangs/clearance', { params });
  return response.data;
};

export const downloadBmnBarangTemplate = async () => {
  return api.get('/bmn/barangs/template', { responseType: 'blob' });
};

export const importBmnBarang = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/bmn/barangs/import', formData, {
    headers: MULTIPART_HEADERS,
  });
  return response.data;
};

// ==========================================
// 2. QR Code Scan, Tracking & Generate BAST/BHST
// ==========================================

export const scanBmnQr = async (qrToken) => {
  const response = await api.get(`/bmn/scan/${encodeURIComponent(qrToken)}`);
  return response.data;
};

export const generateBmnBatchQrLabels = async (payload) => {
  const response = await api.post('/bmn/qr/labels', payload);
  return response.data;
};

export const storeBmnTracking = async (barangId, formData) => {
  const isFormData = formData instanceof FormData;
  const response = await api.post(`/bmn/barangs/${barangId}/tracking`, formData, {
    headers: isFormData ? MULTIPART_HEADERS : undefined,
  });
  return response.data;
};

export const generateBmnBastPdf = async (payload) => {
  return api.post('/bmn/bast/generate', payload, { responseType: 'blob' });
};

// ==========================================
// 3. BMN Pengajuan (Peminjaman / BAST / Pemeliharaan / Pengadaan / Penghapusan)
// ==========================================

export const getBmnPengajuans = async (params) => {
  const response = await api.get('/bmn/pengajuans', { params });
  return response.data;
};

export const getBmnPengajuanSummary = async (params) => {
  const response = await api.get('/bmn/pengajuans/summary', { params });
  return response.data;
};

export const getBmnPengajuan = async (id) => {
  const response = await api.get(`/bmn/pengajuans/${id}`);
  return response.data;
};

export const createBmnPengajuan = async (formData) => {
  const isFormData = formData instanceof FormData;
  const response = await api.post('/bmn/pengajuans', formData, {
    headers: isFormData ? MULTIPART_HEADERS : undefined,
  });
  return response.data;
};

export const updateBmnPengajuan = async (id, data) => {
  if (data instanceof FormData) {
    if (!data.has('_method')) {
      data.append('_method', 'PUT');
    }
    const response = await api.post(`/bmn/pengajuans/${id}`, data, {
      headers: MULTIPART_HEADERS,
    });
    return response.data;
  }
  const response = await api.put(`/bmn/pengajuans/${id}`, data);
  return response.data;
};

export const approveBmnPengajuan = async (id, data) => {
  const isFormData = data instanceof FormData;
  const response = await api.post(`/bmn/pengajuans/${id}/approve`, data, {
    headers: isFormData ? MULTIPART_HEADERS : undefined,
  });
  return response.data;
};

export const rejectBmnPengajuan = async (id, data) => {
  const response = await api.post(`/bmn/pengajuans/${id}/reject`, data);
  return response.data;
};

export const completeBmnPengajuan = async (id) => {
  const response = await api.post(`/bmn/pengajuans/${id}/complete`);
  return response.data;
};

export const deleteBmnPengajuan = async (id) => {
  const response = await api.delete(`/bmn/pengajuans/${id}`);
  return response.data;
};

export const downloadBmnPengajuanTemplate = async () => {
  return api.get('/bmn/pengajuans/template', { responseType: 'blob' });
};

export const importBmnPengajuan = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/bmn/pengajuans/import', formData, {
    headers: MULTIPART_HEADERS,
  });
  return response.data;
};