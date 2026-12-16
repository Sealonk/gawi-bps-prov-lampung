import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getTimKerja = async (params) => {
    const response = await api.get('/master/tim-kerja', { params });
    return response.data;
};

export const getTimKerjaById = async (id) => {
    const response = await api.get(`/master/tim-kerja/${id}`);
    return response.data;
};

export const createTimKerja = async (data) => {
    const response = await api.post('/master/tim-kerja', encodePayload(data));
    return response.data;
};

export const updateTimKerja = async (id, data) => {
    const response = await api.put(`/master/tim-kerja/${id}`, encodePayload(data));
    return response.data;
};

export const deleteTimKerja = async (id) => {
    const response = await api.delete(`/master/tim-kerja/${id}`);
    return response.data;
};

export const exportTimKerja = async (params) => {
    const response = await api.get('/master/tim-kerja/export', {
        params,
        responseType: 'blob'
    });
    return response;
};

export const importTimKerja = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/tim-kerja/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

// Lookup endpoints (ordered by kode asc like 1800-1, 1800-2)
export const lookupTimKerja = async (params) => {
    // Expected params: { satuan_kerja_kode, tahun, search, active_only, per_page }
    const response = await api.get('/master/lookup/tim-kerja', { params });
    return response.data;
};
