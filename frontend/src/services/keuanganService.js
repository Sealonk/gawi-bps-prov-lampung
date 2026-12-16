import api from '../lib/axios';

const SADEWA_STORAGE_KEY_URL = 'gawi_sadewa_api_url';
const SADEWA_STORAGE_KEY_TOKEN = 'gawi_sadewa_api_key';

/**
 * Mendapatkan konfigurasi API WhatsApp Sadewa dari localStorage atau env.
 */
export const getSadewaConfig = () => {
  const envUrl = import.meta.env.VITE_SADEWA_WHATSAPP_URL || 'https://sadewa.statapps.dev/api/v1/send-message';
  const envKey = import.meta.env.VITE_SADEWA_API_KEY || '';

  const storedUrl = typeof window !== 'undefined' ? localStorage.getItem(SADEWA_STORAGE_KEY_URL) : null;
  const storedKey = typeof window !== 'undefined' ? localStorage.getItem(SADEWA_STORAGE_KEY_TOKEN) : null;

  return {
    apiUrl: storedUrl && storedUrl.trim() ? storedUrl.trim() : envUrl,
    apiKey: storedKey && storedKey.trim() ? storedKey.trim() : envKey,
  };
};

/**
 * Menyimpan konfigurasi API WhatsApp Sadewa ke localStorage.
 */
export const saveSadewaConfig = ({ apiUrl, apiKey }) => {
  if (typeof window === 'undefined') return;
  if (apiUrl !== undefined) {
    localStorage.setItem(SADEWA_STORAGE_KEY_URL, String(apiUrl).trim());
  }
  if (apiKey !== undefined) {
    localStorage.setItem(SADEWA_STORAGE_KEY_TOKEN, String(apiKey).trim());
  }
};

/**
 * Standarisasi nomor telepon untuk WhatsApp (format 628xxx).
 */
export const formatPhoneForWhatsApp = (rawPhone) => {
  if (!rawPhone) return '';
  let clean = String(rawPhone).replace(/\D/g, '');
  if (clean.startsWith('0')) {
    clean = '62' + clean.slice(1);
  } else if (clean.startsWith('8')) {
    clean = '62' + clean;
  }
  return clean;
};

/**
 * Mengirim pesan WhatsApp langsung dari FRONTEND menggunakan API Sadewa (https://sadewa.statapps.dev/api/v1/send-message).
 */
export const sendSadewaWhatsAppMessage = async ({
  phone,
  message,
  apiUrl,
  apiKey,
}) => {
  const config = getSadewaConfig();
  const targetUrl = (apiUrl || config.apiUrl || 'https://sadewa.statapps.dev/api/v1/send-message').trim();
  const token = (apiKey || config.apiKey || '').trim();

  if (!token) {
    throw new Error('API Key / Token Sadewa belum dikonfigurasi. Silakan isi API Key di Pengaturan WhatsApp.');
  }

  const cleanPhone = formatPhoneForWhatsApp(phone);
  if (!cleanPhone || cleanPhone.length < 8) {
    throw new Error(`Nomor telepon tidak valid: "${phone || '-'}"`);
  }

  // Kirim langsung via fetch di browser
  const payload = {
    phone: cleanPhone,
    number: cleanPhone,
    target: cleanPhone,
    recipient: cleanPhone,
    message: message || '',
  };

  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
      'x-api-key': token,
    },
    body: JSON.stringify(payload),
  });

  let responseData = null;
  try {
    responseData = await response.json();
  } catch {
    const rawText = await response.text().catch(() => '');
    responseData = { raw: rawText };
  }

  if (!response.ok) {
    const errorMsg =
      responseData?.error ||
      responseData?.message ||
      `Gagal mengirim WhatsApp (HTTP ${response.status})`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.response = responseData;
    throw error;
  }

  return responseData;
};

// ==========================================
// BACKEND API NOTIFIKASI KEUANGAN
// ==========================================

export const getKeuanganNotifikasis = async (params) => {
  const response = await api.get('/keuangan/notifikasis', { params });
  return response.data;
};

export const getKeuanganNotifikasiSummary = async (params) => {
  const response = await api.get('/keuangan/notifikasis/summary', { params });
  return response.data;
};

export const downloadKeuanganNotifikasiTemplate = async () => {
  const response = await api.get('/keuangan/notifikasis/template', {
    responseType: 'blob',
  });
  return response;
};

export const importKeuanganNotifikasi = async (file, kategoriId = null) => {
  const formData = new FormData();
  formData.append('file', file);
  if (kategoriId) formData.append('kategori_id', kategoriId);
  const response = await api.post('/keuangan/notifikasis/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Tandai status notifikasi di backend (terkirim / gagal) beserta response_log hasil kirim frontend.
 */
export const sendKeuanganNotifikasi = async (id, payload = {}) => {
  const response = await api.post(`/keuangan/notifikasis/${id}/send`, payload);
  return response.data;
};

/**
 * Tandai status notifikasi massal di backend.
 * Mendukung { ids: [...] } atau { results: [{ id, status, response_log }] }
 */
export const sendBatchKeuanganNotifikasi = async (data) => {
  const payload = Array.isArray(data) ? { ids: data } : data;
  const response = await api.post('/keuangan/notifikasis/send-batch', payload);
  return response.data;
};

export const deleteKeuanganNotifikasi = async (id) => {
  const response = await api.delete(`/keuangan/notifikasis/${id}`);
  return response.data;
};

export const deleteBatchKeuanganNotifikasi = async (ids) => {
  const response = await api.post('/keuangan/notifikasis/delete-batch', { ids });
  return response.data;
};

/**
 * Mengambil format template pesan notifikasi WhatsApp aktif dan perizinan role.
 */
export const getKeuanganTemplatePesan = async () => {
  const response = await api.get('/keuangan/notifikasis/template-pesan');
  return response.data;
};

/**
 * Memperbarui format template pesan notifikasi WhatsApp (dilarang untuk role keuangan-supervisor).
 */
export const updateKeuanganTemplatePesan = async (payload) => {
  const response = await api.post('/keuangan/notifikasis/template-pesan', payload);
  return response.data;
};

/**
 * Sinkronisasi nomor HP yang masih kosong dari database Master Pegawai & Mitra.
 */
export const syncKeuanganContacts = async () => {
  const response = await api.post('/keuangan/notifikasis/sync-contacts');
  return response.data;
};

// ==========================================
// KATEGORI NOTIFIKASI KEUANGAN
// ==========================================

export const getKeuanganKategoris = async (params) => {
  const response = await api.get('/keuangan/kategoris', { params });
  return response.data;
};

export const createKeuanganKategori = async (payload) => {
  const response = await api.post('/keuangan/kategoris', payload);
  return response.data;
};

export const updateKeuanganKategori = async (id, payload) => {
  const response = await api.put(`/keuangan/kategoris/${id}`, payload);
  return response.data;
};

export const deleteKeuanganKategori = async (id) => {
  const response = await api.delete(`/keuangan/kategoris/${id}`);
  return response.data;
};

export const getKeuanganKategoriTemplate = async (id) => {
  const response = await api.get(`/keuangan/kategoris/${id}/template`);
  return response.data;
};

export const updateKeuanganKategoriTemplate = async (id, payload) => {
  const response = await api.post(`/keuangan/kategoris/${id}/template`, payload);
  return response.data;
};

// ==========================================
// BLAST / REKAP NOTIFIKASI KEUANGAN
// ==========================================

export const createManualKeuanganNotifikasi = async (payload) => {
  const response = await api.post('/keuangan/notifikasis/manual', payload);
  return response.data;
};

export const createKolektifKeuanganNotifikasi = async (payload) => {
  const response = await api.post('/keuangan/notifikasis/kolektif', payload);
  return response.data;
};

export const getKeuanganRecapPenerima = async (params) => {
  const response = await api.get('/keuangan/notifikasis/recap', { params });
  return response.data;
};

export const storeKeuanganRecap = async (payload) => {
  const response = await api.post('/keuangan/notifikasis/recap/store', payload);
  return response.data;
};
