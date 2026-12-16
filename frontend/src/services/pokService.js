import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getPOK = async (params) => {
    const response = await api.get('/master/pok', { params });
    return response.data;
};

export const getPOKById = async (id) => {
    const response = await api.get(`/master/pok/${id}`);
    return response.data;
};

export const createPOK = async (data) => {
    const response = await api.post('/master/pok', encodePayload(data));
    return response.data;
};

export const updatePOK = async (id, data) => {
    const response = await api.put(`/master/pok/${id}`, encodePayload(data));
    return response.data;
};

export const deletePOK = async (id) => {
    const response = await api.delete(`/master/pok/${id}`);
    return response.data;
};

export const exportPOK = async (params) => {
    const response = await api.get('/master/pok/export', {
        params,
        responseType: 'blob'
    });
    return response;
};

export const importPOK = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/pok/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

// Lookup endpoints (ordered by tahun_anggaran then satuan_kerja)
export const lookupPOK = async (params) => {
    // Expected params: { tahun_anggaran, satuan_kerja_kode, search, per_page }
    const response = await api.get('/master/lookup/pok', { params });
    return response.data;
};
