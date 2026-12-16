import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getAkunZoomList = async (params) => {
    const response = await api.get('/master/akun-zoom', { params });
    return response.data;
};

export const lookupAkunZoom = async (params) => {
    const response = await api.get('/master/lookup/akun-zoom', { params });
    return response.data;
};

export const createAkunZoom = async (data) => {
    const response = await api.post('/master/akun-zoom', encodePayload(data));
    return response.data;
};

export const updateAkunZoom = async (id, data) => {
    const response = await api.put(`/master/akun-zoom/${id}`, encodePayload(data));
    return response.data;
};

export const deleteAkunZoom = async (id) => {
    const response = await api.delete(`/master/akun-zoom/${id}`);
    return response.data;
};

export const exportAkunZoom = async (data) => {
    const response = await api.post('/master/akun-zoom/export', encodePayload(data), {
        responseType: 'blob'
    });
    return response;
};

export const importAkunZoom = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/akun-zoom/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};
