import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getMitraList = async (params) => {
    const response = await api.get('/master/mitra', { params });
    return response.data;
};

// Lookup endpoints
export const lookupMitra = async (params) => {
    // Expected params: { search, active_only, per_page }
    // Default: hanya mitra AKTIF (status=true). Gunakan active_only=null/0 untuk menampilkan semua status.
    const finalParams = { ...(params || {}) };
    if (!('active_only' in finalParams)) {
        finalParams.active_only = 1;
    }
    const response = await api.get('/master/lookup/mitra', { params: finalParams });
    return response.data;
};

export const createMitra = async (data) => {
    const response = await api.post('/master/mitra', encodePayload(data));
    return response.data;
};

export const updateMitra = async (id, data) => {
    const response = await api.put(`/master/mitra/${id}`, encodePayload(data));
    return response.data;
};

export const deleteMitra = async (id) => {
    const response = await api.delete(`/master/mitra/${id}`);
    return response.data;
};

export const moveMitraToStakeholder = async (id, data) => {
    const response = await api.post(`/master/mitra/${id}/move-to-stakeholder`, encodePayload(data));
    return response.data;
};

export const exportMitra = async (data) => {
    const response = await api.post('/master/mitra/export', encodePayload(data), {
        responseType: 'blob'
    });
    return response;
};

export const importMitra = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/mitra/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};
