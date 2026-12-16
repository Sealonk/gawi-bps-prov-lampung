import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getAktivitas = async (params, signal) => (await api.get('/aktivitas', { params, signal })).data;

export const getAktivitasPegawai = async (nip, params) =>
    (await api.get(`/aktivitas/pegawai/${nip}`, { params })).data;

export const getAktivitasTokens = async (params) => (await api.get('/aktivitas/tokens', { params })).data;

export const regenerateAktivitasToken = async (nip) =>
    (await api.post(`/aktivitas/pegawai/${nip}/regenerate-token`, encodePayload({}))).data;

export const createKegiatan = async (data) => (await api.post('/aktivitas/kegiatan', encodePayload(data))).data;

export const updateKegiatan = async (slug, data) =>
    (await api.put(`/aktivitas/kegiatan/${slug}`, encodePayload(data))).data;

export const deleteKegiatan = async (slug) => (await api.delete(`/aktivitas/kegiatan/${slug}`)).data;

/** URL halaman publik yang dimasukkan ke dalam QR Code. */
export const buildAktivitasPublicUrl = (token) => {
    const base = (import.meta.env.VITE_BASE_PATH || '/').replace(/\/+$/, '');
    return `${window.location.origin}${base}/aktivitas-public/${token}`;
};

export const TIPE_LABEL = {
    perjalanan_dinas: 'Perjalanan Dinas',
    rapat: 'Rapat',
    kegiatan: 'Kegiatan',
};

export const JENIS_KEGIATAN = [
    { value: 'cuti', label: 'Cuti' },
    { value: 'wfh', label: 'WFH' },
    { value: 'lapangan', label: 'Kegiatan Lapangan' },
    { value: 'pelatihan', label: 'Pelatihan' },
    { value: 'lainnya', label: 'Lainnya' },
];
