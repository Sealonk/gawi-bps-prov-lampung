import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const permohonanListKey = ['perjalanan-dinas', 'permohonan'];

export const getPermohonanList = async (params, signal) => {
    const response = await api.get('/perjalanan-dinas/permohonan', { params, signal });
    return response.data;
};

export const getPermohonanDetail = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/permohonan/${idOrSlug}`);
    return response.data;
};

export const createPermohonan = async (data) => {
    const response = await api.post('/perjalanan-dinas/permohonan', encodePayload(data));
    return response.data;
};

export const updatePermohonan = async (idOrSlug, data) => {
    const response = await api.put(`/perjalanan-dinas/permohonan/${idOrSlug}`, encodePayload(data));
    return response.data;
};

export const submitPermohonan = async (idOrSlug) => {
    const response = await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/submit`);
    return response.data;
};

export const approvePermohonan = async (idOrSlug, data = null) => {
    const payload = data ? encodePayload(data) : undefined;
    const response = await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/approve`, payload);
    return response.data;
};

export const rejectPermohonan = async (idOrSlug, data = null) => {
    const payload = data ? encodePayload(data) : undefined;
    const response = await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/reject`, payload);
    return response.data;
};

export const deletePermohonan = async (idOrSlug) => {
    const response = await api.delete(`/perjalanan-dinas/permohonan/${idOrSlug}`);
    return response.data;
};

export const savePermohonanPelaksana = async (idOrSlug, pelaksana) => {
    const response = await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/pelaksana`, encodePayload({ pelaksana }));
    return response.data;
};

export const createSuratFromPermohonan = async (idOrSlug, data) => {
    const response = await api.post(`/perjalanan-dinas/permohonan/${idOrSlug}/create-surat`, encodePayload(data));
    return response.data;
};

export const downloadPermohonanTemplate = async () => {
    const response = await api.get('/perjalanan-dinas/permohonan/template', {
        responseType: 'blob'
    });
    return response;
};

export const importPermohonan = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/perjalanan-dinas/permohonan/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const getSuratTugasList = async (params) => {
    const response = await api.get('/perjalanan-dinas/surat-tugas', { params });
    return response.data;
};

export const getSuratTugasDetail = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/surat-tugas/${idOrSlug}`);
    return response.data;
};

export const createSuratTugas = async (data) => {
    const config = {};
    if (data instanceof FormData) {
        config.headers = {
            'Content-Type': 'multipart/form-data'
        };
    }
    const body = data instanceof FormData ? data : encodePayload(data);
    const response = await api.post('/perjalanan-dinas/surat-tugas', body, config);
    return response.data;
};

export const getSuratTugasNextNumber = async (params) => {
    const response = await api.get('/perjalanan-dinas/surat-tugas/last-number', { params });
    return response.data;
};

export const savePelaksana = async (idOrSlug, pelaksana) => {
    const response = await api.post(`/perjalanan-dinas/surat-tugas/${idOrSlug}/pelaksana`, encodePayload({ pelaksana }));
    return response.data;
};

export const updateSuratTugas = async (idOrSlug, data) => {
    const config = {};
    let url = `/perjalanan-dinas/surat-tugas/${idOrSlug}`;
    
    if (data instanceof FormData) {
        config.headers = {
            'Content-Type': 'multipart/form-data'
        };
        // Use POST with _method=PUT for FormData updates (Laravel quirk)
        // Ensure _method is appended by the caller, but we must use POST here
        // If the caller appended _method, it will be in the FormData
        // If not, we can't easily check FormData content without iterate.
        // Assuming caller handles _method or we just use POST.
        // Standard Laravel resource update with file: POST to URL with _method=PUT
        return (await api.post(url, data, config)).data;
    }
    
    const response = await api.put(url, encodePayload(data));
    return response.data;
};

export const uploadSuratTugasFile = async (idOrSlug, file) => {
    const formData = new FormData();
    formData.append('file_surat_tugas', file);
    const response = await api.post(`/perjalanan-dinas/surat-tugas/${idOrSlug}/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const deleteSuratTugas = async (idOrSlug) => {
    const response = await api.delete(`/perjalanan-dinas/surat-tugas/${idOrSlug}`);
    return response.data;
};

export const generateSuratTugasPublicLink = async (idOrSlug, durationDays) => {
    const response = await api.post(
        `/perjalanan-dinas/surat-tugas/${idOrSlug}/public-link/generate`,
        encodePayload({ duration_days: Number(durationDays) })
    );
    return response.data;
};

export const revokeSuratTugasPublicLink = async (idOrSlug) => {
    const response = await api.post(`/perjalanan-dinas/surat-tugas/${idOrSlug}/public-link/revoke`);
    return response.data;
};

export const resetSuratTugasPublicPin = async (idOrSlug) => {
    const response = await api.post(`/perjalanan-dinas/surat-tugas/${idOrSlug}/public-link/reset-pin`);
    return response.data;
};

export const generateSuratTugasWord = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/surat-tugas/${idOrSlug}/generate-word`, {
        responseType: 'blob'
    });
    return response;
};

export const generateSuratTugasPdf = async (slug) => {
    const response = await api.get(`/generations/surat-tugas/${slug}/generate-pdf`, {
        responseType: 'blob'
    });
    return response;
};

export const downloadSuratTugasPdf = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/surat-tugas/${idOrSlug}/download`, {
        responseType: 'blob'
    });
    return response;
};

export const updatePelaksanaStatus = async (id, data) => {
    const response = await api.put(`/perjalanan-dinas/pelaksana/${id}`, encodePayload(data));
    return response.data;
};

export const updatePelaksanaSpd = async (id, data) => {
    const response = await api.put(`/perjalanan-dinas/pelaksana/${id}/spd`, encodePayload(data));
    return response.data;
};

export const deletePelaksana = async (id) => {
    const response = await api.delete(`/perjalanan-dinas/pelaksana/${id}`);
    return response.data;
};

export const exportSuratTugas = async (columns) => {
    const response = await api.post('/perjalanan-dinas/surat-tugas/export', { columns }, {
        responseType: 'blob'
    });
    return response;
};

export const importSuratTugas = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/perjalanan-dinas/surat-tugas/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const downloadSuratTugasTemplate = async () => {
    const response = await api.get('/perjalanan-dinas/surat-tugas/template', {
        responseType: 'blob'
    });
    return response;
};

export const getEligibleSuratTugasForLaporan = async (params) => {
    const response = await api.get('/perjalanan-dinas/laporan/eligible/surat-tugas', { params });
    return response.data;
};

// Laporan
export const getLaporanList = async (params) => {
    const response = await api.get('/perjalanan-dinas/laporan', { params });
    return response.data;
};

export const getLaporanDetail = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/laporan/${idOrSlug}`);
    const payload = response.data || {};
    if (payload && typeof payload === 'object' && payload.data) {
        const core = payload.data;
        const extraPelaksanas = Array.isArray(payload.pelaksanas) ? payload.pelaksanas : [];
        return {
            ...core,
            pelaksanas: extraPelaksanas.length
                ? extraPelaksanas
                : Array.isArray(core.pelaksanas)
                ? core.pelaksanas
                : []
        };
    }
    return payload;
};

export const createLaporan = async (data) => {
    const isFormData = data instanceof FormData;
    const body = isFormData ? data : encodePayload(data);
    const config = isFormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : {};
    const response = await api.post('/perjalanan-dinas/laporan', body, config);
    return response.data;
};

export const updateLaporan = async (idOrSlug, data) => {
    const isFormData = data instanceof FormData;
    if (isFormData) {
        data.append('_method', 'PUT');
        const response = await api.post(`/perjalanan-dinas/laporan/${idOrSlug}`, data, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    }
    const body = encodePayload(data);
    const response = await api.put(`/perjalanan-dinas/laporan/${idOrSlug}`, body);
    return response.data;
};

export const deleteLaporan = async (idOrSlug) => {
    const response = await api.delete(`/perjalanan-dinas/laporan/${idOrSlug}`);
    return response.data;
};

export const exportLaporan = async (columns) => {
    const response = await api.post('/perjalanan-dinas/laporan/export', encodePayload({ columns }), {
        responseType: 'blob'
    });
    return response;
};

export const approveLaporan = async (idOrSlug) => {
    const response = await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/approve`);
    return response.data;
};

export const unapproveLaporan = async (idOrSlug) => {
    const response = await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/unapprove`);
    return response.data;
};

export const rejectLaporan = async (idOrSlug, catatan) => {
    const response = await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/reject`, { catatan });
    return response.data;
};

export const finishLaporan = async (idOrSlug) => {
    const response = await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/finish`);
    return response.data;
};

export const generateLaporanWord = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/laporan/${idOrSlug}/generate`, {
        responseType: 'blob'
    });
    return response;
};

export const generateLaporanPdf = async (slug) => {
    const response = await api.get(`/perjalanan-dinas/laporan/${slug}/generate-pdf`, {
        responseType: 'blob'
    });
    return response;
};

export const generateSuratPernyataanTidakMenginapHotel = async (payload) => {
    const response = await api.post('/perjalanan-dinas/surat-pernyataan/penginapan-30/generate', encodePayload(payload), {
        responseType: 'blob'
    });
    return response;
};

export const generateSuratPernyataanTidakMenggunakanKendaraanDinas = async (payload) => {
    const response = await api.post('/perjalanan-dinas/surat-pernyataan/tidak-menggunakan-kendaraan-dinas/generate', encodePayload(payload), {
        responseType: 'blob'
    });
    return response;
};

export const importLaporan = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/perjalanan-dinas/laporan/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const uploadLaporanFile = async (idOrSlug, file) => {
    const formData = new FormData();
    formData.append('file_laporan', file);
    const response = await api.post(`/perjalanan-dinas/laporan/${idOrSlug}/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const downloadLaporanFile = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/laporan/${idOrSlug}/download`, {
        responseType: 'blob'
    });
    return response;
};

// Tindak Lanjut
export const getTindakLanjutList = async (params) => {
    const response = await api.get('/perjalanan-dinas/tindak-lanjut', { params });
    return response.data;
};

export const getTindakLanjutDetail = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/tindak-lanjut/${idOrSlug}`);
    return response.data;
};

export const createTindakLanjut = async (data) => {
    const isFormData = data instanceof FormData;
    const config = isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
    const body = isFormData ? data : encodePayload(data);
    const response = await api.post('/perjalanan-dinas/tindak-lanjut', body, config);
    return response.data;
};

export const updateTindakLanjut = async (idOrSlug, data) => {
    const isFormData = data instanceof FormData;
    const config = isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
    const response = await api.put(`/perjalanan-dinas/tindak-lanjut/${idOrSlug}`, data, config);
    return response.data;
};

export const deleteTindakLanjut = async (idOrSlug) => {
    const response = await api.delete(`/perjalanan-dinas/tindak-lanjut/${idOrSlug}`);
    return response.data;
};

export const exportTindakLanjut = async (columns) => {
    const response = await api.post('/perjalanan-dinas/tindak-lanjut/export', encodePayload({ columns }), {
        responseType: 'blob'
    });
    return response;
};

export const importTindakLanjut = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/perjalanan-dinas/tindak-lanjut/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

// Rincian Biaya
export const getRincianBiayaList = async (params) => {
    const response = await api.get('/perjalanan-dinas/rincian-biaya', { params });
    return response.data;
};

export const getRincianBiayaDetail = async (idOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`);
    return response.data;
};

export const createRincianBiaya = async (data) => {
    if (data instanceof FormData) {
        const response = await api.post('/perjalanan-dinas/rincian-biaya', data, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    }
    const response = await api.post('/perjalanan-dinas/rincian-biaya', encodePayload(data));
    return response.data;
};

export const updateRincianBiaya = async (idOrSlug, data) => {
    if (data instanceof FormData) {
        const response = await api.post(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`, data, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    }
    const response = await api.put(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`, encodePayload(data));
    return response.data;
};

export const deleteRincianBiaya = async (idOrSlug) => {
    const response = await api.delete(`/perjalanan-dinas/rincian-biaya/${idOrSlug}`);
    return response.data;
};

export const exportRincianBiaya = async (columns) => {
    const response = await api.post('/perjalanan-dinas/rincian-biaya/export', encodePayload({ columns }), {
        responseType: 'blob'
    });
    return response;
};

export const importRincianBiaya = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/perjalanan-dinas/rincian-biaya/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const downloadKwitansiWord = async (laporanIdOrSlug) => {
    const response = await api.get(`/perjalanan-dinas/laporan/${laporanIdOrSlug}/download-kwitansi`, {
        responseType: 'blob'
    });
    return response;
};

export const uploadKwitansiPdf = async (laporanIdOrSlug, file) => {
    const formData = new FormData();
    formData.append('file_kwitansi', file);
    const response = await api.post(`/perjalanan-dinas/laporan/${laporanIdOrSlug}/upload-kwitansi`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const generateRincianBiayaKwitansiPdf = async (slug, params = {}) => {
    const response = await api.get(`/generations/rincian-biaya/${slug}/generate-pdf`, {
        params,
        responseType: 'blob'
    });
    return response;
};

// Monitoring
export const getMonitoringKalender = async (params) => {
    // params: { month, year, ... }
    const response = await api.get('/perjalanan-dinas/monitoring/kalender', { params });
    return response.data;
};

export const getMonitoringMatriks = async (params) => {
    // params: { year, type: 'pegawai'|'satker', ... }
    const response = await api.get('/perjalanan-dinas/monitoring/matriks', { params });
    return response.data;
};

export const getMonitoringDetailList = async (params) => {
    // params: { year, month, type, id (pegawai/satker id) }
    const response = await api.get('/perjalanan-dinas/monitoring/detail', { params });
    return response.data;
};

// Rekapitulasi
export const getRekapitulasiByAkun = async (params) => {
    const response = await api.get('/perjalanan-dinas/rekapitulasi/by-akun', { params });
    return response.data;
};

export const downloadRekapitulasiByAkunZip = async (params) => {
    const response = await api.get('/perjalanan-dinas/rekapitulasi/by-akun/download-zip', {
        params,
        responseType: 'blob'
    });
    return response;
};

export const getRekapitulasiByPegawai = async (params) => {
    const response = await api.get('/perjalanan-dinas/rekapitulasi/by-pegawai', { params });
    return response.data;
};

export const getRekapitulasiByPegawaiDetail = async (params) => {
    const response = await api.get('/perjalanan-dinas/rekapitulasi/by-pegawai-detail', { params });
    return response.data;
};

export const exportRekapitulasiByAkun = async (params) => {
    const response = await api.get('/perjalanan-dinas/rekapitulasi/by-akun/export', {
        params,
        responseType: 'blob'
    });
    return response;
};

export const exportRekapitulasiByPegawai = async (params) => {
    const response = await api.get('/perjalanan-dinas/rekapitulasi/by-pegawai/export', {
        params,
        responseType: 'blob'
    });
    return response;
};
