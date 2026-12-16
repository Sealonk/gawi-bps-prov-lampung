import api from '../lib/axios';

const ENDPOINT = '/pengaturan/theme';

/**
 * Mendapatkan konfigurasi tema global aktif dari backend.
 */
export const getGlobalTheme = async () => {
  try {
    const response = await api.get(ENDPOINT);
    return response?.data?.data || null;
  } catch (error) {
    console.error('Failed to fetch global theme:', error);
    return null;
  }
};

/**
 * Menyimpan pembaruan konfigurasi tema global ke backend.
 * Hanya dapat dilakukan oleh admin / pengguna dengan hak akses.
 */
export const updateGlobalTheme = async (data) => {
  const response = await api.post(ENDPOINT, data);
  return response?.data;
};

/**
 * Mereset konfigurasi tema global ke pengaturan default.
 */
export const resetGlobalTheme = async () => {
  const response = await api.post(`${ENDPOINT}/reset`);
  return response?.data;
};
