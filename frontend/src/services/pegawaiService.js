import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getPegawaiList = async (params) => {
    const response = await api.get('/master/pegawai', { params });
    return response.data;
};

export const createPegawai = async (data) => {
    const response = await api.post('/master/pegawai', encodePayload(data));
    return response.data;
};

export const searchExternalPegawai = async (query, type = 'auto') => {
    const response = await api.get('/master/pegawai/search-external', { params: { query, type } });
    return response.data;
};

export const storeExternalPegawai = async (data) => {
    const response = await api.post('/master/pegawai/store-external', encodePayload(data));
    return response.data;
};

export const updatePegawai = async (id, data) => {
    const response = await api.put(`/master/pegawai/${id}`, encodePayload(data));
    return response.data;
};

export const deletePegawai = async (id) => {
    const response = await api.delete(`/master/pegawai/${id}`);
    return response.data;
};

export const exportPegawai = async (data) => {
    const response = await api.post('/master/pegawai/export', encodePayload(data), {
        responseType: 'blob'
    });
    return response;
};

export const importPegawai = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/pegawai/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

// Lookup endpoints (ordered by nip_baru)
export const lookupPegawai = async (params) => {
    // Expected params: { satuan_kerja_kode, tim_kerja_id, search, active_only, per_page }
    // Default: hanya pegawai AKTIF (status=true). Gunakan active_only=null/0 untuk menampilkan semua status.
    const finalParams = { ...(params || {}) };
    if (!('active_only' in finalParams)) {
        finalParams.active_only = 1;
    }
    const response = await api.get('/master/lookup/pegawai', { params: finalParams });
    return response.data;
};

const extractRows = (json) => {
    if (!json) return [];
    if (Array.isArray(json)) return json;
    if (Array.isArray(json.raw_data)) return json.raw_data;
    if (Array.isArray(json.data)) {
        const inner = json.data;
        if (Array.isArray(inner.data)) return inner.data;
        if (Array.isArray(inner.raw_data)) return inner.raw_data;
        return inner;
    }
    if (json.data && typeof json.data === 'object') {
        if (Array.isArray(json.data.raw_data)) return json.data.raw_data;
        if (Array.isArray(json.data.data)) return json.data.data;
    }
    return [];
};

const hasMorePages = (json, page, perPage, rowsLength) => {
    if (!rowsLength) return false;
    // Jika API mengembalikan raw_data sekaligus atau panjang data >= total
    if (json && typeof json.total === 'number' && rowsLength >= json.total) {
        return false;
    }
    if (json && typeof json.total === 'number') {
        return page * perPage < json.total;
    }
    if (json && json.data && typeof json.data.total === 'number') {
        if (rowsLength >= json.data.total) return false;
        return page * perPage < json.data.total;
    }
    return rowsLength >= perPage;
};

export const fetchWawaiFromBrowser = async () => {
    const syncUrl = import.meta.env.VITE_PEGAWAI_SYNC_URL;
    if (!syncUrl) {
        throw new Error('VITE_PEGAWAI_SYNC_URL belum diatur di .env frontend.');
    }

    let response;
    try {
        response = await fetch(syncUrl, {
            method: 'GET',
            headers: { Accept: 'application/json' },
        });
    } catch {
        throw new Error(
            'Browser diblokir CORS saat mengambil data dari API Wawai (server Wawai hanya mengizinkan origin https://wawai.statapps.dev). Minta admin Wawai menambahkan origin https://gawi.web.bps.go.id pada CORS, atau gunakan tab "Upload / Paste JSON Wawai".'
        );
    }

    if (!response.ok) {
        throw new Error(`Gagal mengambil data dari API Wawai (HTTP ${response.status}).`);
    }

    const json = await response.json();
    const rows = extractRows(json).filter((r) => r && typeof r === 'object' && (r.nip_baru || r.nip));
    if (rows.length === 0) {
        throw new Error('Data pegawai dari API Wawai kosong.');
    }
    return rows;
};

export const syncPegawai = async (onProgress, rows = null) => {
    let payloadRows = Array.isArray(rows) && rows.length > 0 ? rows : null;

    if (!payloadRows) {
        if (onProgress) {
            onProgress({
                percent: 25,
                text: 'Mengambil Data dari API Wawai',
                detail: 'Browser sedang mengambil data JSON pegawai dari API Wawai...'
            });
        }
        payloadRows = await fetchWawaiFromBrowser();
    }

    if (onProgress) {
        onProgress({
            percent: 60,
            text: 'Menyinkronkan ke Database',
            detail: `Mengirim ${payloadRows.length} data pegawai ke server backend...`
        });
    }

    try {
        const response = await api.post('/master/pegawai/sync', { data: payloadRows });
        const resData = response.data || {};

        if (onProgress) {
            onProgress({
                percent: 100,
                text: 'Sinkronisasi Selesai',
                detail: resData.message || 'Data pegawai berhasil disinkronkan.'
            });
        }

        return resData;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || 'Gagal melakukan sinkronisasi data pegawai.';
        throw new Error(errMsg);
    }
};
