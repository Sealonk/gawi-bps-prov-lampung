import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getSatuanKerja = async (params) => {
    const response = await api.get('/master/satuan-kerja', { params });
    return response.data;
};

export const getSatuanKerjaById = async (id) => {
    const response = await api.get(`/master/satuan-kerja/${id}`);
    return response.data;
};

export const createSatuanKerja = async (data) => {
    const response = await api.post('/master/satuan-kerja', encodePayload(data));
    return response.data;
};

export const updateSatuanKerja = async (id, data) => {
    const response = await api.put(`/master/satuan-kerja/${id}`, encodePayload(data));
    return response.data;
};

export const deleteSatuanKerja = async (id) => {
    const response = await api.delete(`/master/satuan-kerja/${id}`);
    return response.data;
};

export const exportSatuanKerja = async (params) => {
    const response = await api.get('/master/satuan-kerja/export', {
        params,
        responseType: 'blob'
    });
    return response;
};

export const importSatuanKerja = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/satuan-kerja/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const satkerLookupKey = ['master', 'lookup-satuan-kerja'];
export const satkerLookupQuery = (params = { active_only: 1 }) => ({
    queryKey: [...satkerLookupKey, params],
    queryFn: ({ signal }) => lookupSatuanKerja(params, signal),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
});

// Lookup endpoints (ordered by kode asc, lightweight for dropdowns)
export const lookupSatuanKerja = async (params, signal) => {
    // Expected params: { search, active_only, per_page }
    const response = await api.get('/master/lookup/satuan-kerja', { params, signal });
    return response.data;
};
