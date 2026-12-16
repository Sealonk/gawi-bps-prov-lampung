import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getPenggunaList = async (params) => {
    const response = await api.get('/master/pengguna', { params });
    return response.data;
};

export const createPengguna = async (data) => {
    const response = await api.post('/master/pengguna', encodePayload(data));
    return response.data;
};

export const updatePengguna = async (id, data) => {
    const response = await api.put(`/master/pengguna/${id}`, encodePayload(data));
    return response.data;
};

export const deletePengguna = async (id) => {
    const response = await api.delete(`/master/pengguna/${id}`);
    return response.data;
};

export const exportPengguna = async (data) => {
    const response = await api.post('/master/pengguna/export', encodePayload(data), {
        responseType: 'blob'
    });
    return response;
};

export const importPengguna = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/pengguna/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const bulkAssignPenggunaRoles = async (data) => {
    const response = await api.post('/master/pengguna/bulk-roles', encodePayload(data));
    return response.data;
};

// Lookup endpoints (ordered by related pegawai.nip_baru asc; others later)
export const lookupPengguna = async (params) => {
    // Expected params: { search, status, per_page }
    const response = await api.get('/master/lookup/pengguna', { params });
    return response.data;
};
