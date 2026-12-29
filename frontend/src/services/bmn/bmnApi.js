import api from '../../lib/axios';
import { encodePayload } from '../../lib/payloadEncoder';

const PREFIX = '/bmn';

/** Respons backend `{ status, message, data }`. */
export const ambil = async (url, params) => (await api.get(`${PREFIX}${url}`, { params })).data;

/** Daftar berhalaman. `summary` dan tambahan lain digabung ke `data` agar mudah dipakai tabel. */
export const ambilDaftar = async (url, params) => {
  const { data, summary, ...lain } = await ambil(url, params);
  const { status, message, ...tambahan } = lain;
  return { status, message, data: { ...data, ...tambahan, jumlah: summary } };
};

export const kirim = async (url, isi = {}) => (await api.post(`${PREFIX}${url}`, encodePayload(isi))).data;
export const ubah = async (url, isi = {}) => (await api.put(`${PREFIX}${url}`, encodePayload(isi))).data;
export const hapus = async (url) => (await api.delete(`${PREFIX}${url}`)).data;

/** Endpoint publik berada di luar prefix `/bmn` dan tidak memerlukan login. */
export const ambilPublik = async (url) => (await api.get(`/publik${url}`)).data;

/** Mengambil isi file. Pesan kesalahan server ikut dibaca karena respons blob tidak otomatis menjadi JSON. */
export const ambilBlob = async (url, params) => {
  try {
    return (await api.get(url, { params, responseType: 'blob' })).data;
  } catch (error) {
    if (error.response?.data instanceof Blob) {
      error.response.data = await error.response.data.text().then(JSON.parse).catch(() => ({}));
    }
    throw error;
  }
};

/** Menyimpan isi file ke perangkat pengguna. */
export const simpanKePerangkat = (blob, nama) => {
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement('a');
  tautan.href = url;
  // Garis miring pada nomor dokumen tidak boleh ada di nama file
  tautan.download = nama.replace(/[\\/]+/g, '-');
  tautan.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Pesan kesalahan dari server, atau pesan umum bila server tidak menjawab. */
export const pesanGalat = (error, bawaan = 'Terjadi kesalahan. Silakan coba lagi.') =>
  error?.response?.data?.message || bawaan;
