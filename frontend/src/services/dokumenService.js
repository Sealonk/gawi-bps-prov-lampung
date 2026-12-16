import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getDokumens = async (params) => {
    const response = await api.get('/dokumen/dokumens', { params });
    return response.data;
};

export const getDokumenById = async (id) => {
    const response = await api.get(`/dokumen/dokumens/${id}`);
    return response.data;
};

export const createDokumen = async (data) => {
    const response = await api.post('/dokumen/dokumens', encodePayload(data));
    return response.data;
};

export const updateDokumen = async (id, data) => {
    const response = await api.put(`/dokumen/dokumens/${id}`, encodePayload(data));
    return response.data;
};

export const deleteDokumen = async (id) => {
    const response = await api.delete(`/dokumen/dokumens/${id}`);
    return response.data;
};

export const getKodeSurat = async (params) => {
    const response = await api.get('/dokumen/kode-surat', { params });
    return response.data;
};

export const getDokumenMonitoring = async (params) => {
    const response = await api.get('/dokumen/monitoring', { params });
    return response.data;
};
