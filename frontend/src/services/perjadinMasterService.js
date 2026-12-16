import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getJabatanPerjadinList = async (params) => {
    const response = await api.get('/master/perjadin/jabatan', { params });
    return response.data;
};

export const getJabatanPerjadinDetail = async (id) => {
    const response = await api.get(`/master/perjadin/jabatan/${id}`);
    return response.data;
};

export const createJabatanPerjadin = async (data) => {
    const response = await api.post('/master/perjadin/jabatan', encodePayload(data));
    return response.data;
};

export const updateJabatanPerjadin = async (id, data) => {
    const response = await api.put(`/master/perjadin/jabatan/${id}`, encodePayload(data));
    return response.data;
};

export const deleteJabatanPerjadin = async (id) => {
    const response = await api.delete(`/master/perjadin/jabatan/${id}`);
    return response.data;
};

export const exportJabatanPerjadin = async () => {
    const response = await api.get('/master/perjadin/jabatan/export', {
        responseType: 'blob'
    });
    return response;
};

export const importJabatanPerjadin = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/perjadin/jabatan/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};
