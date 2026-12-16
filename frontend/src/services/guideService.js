import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getGuides = async (params) => {
    const response = await api.get('/dokumentasi/panduan', { params });
    return response.data;
};

export const createGuide = async (data) => {
    const body = data instanceof FormData ? data : encodePayload(data);
    const response = await api.post('/dokumentasi/panduan', body, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const updateGuide = async (id, data) => {
    const body = data instanceof FormData ? data : encodePayload(data);
    const response = await api.post(`/dokumentasi/panduan/${id}`, body, {
         headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const deleteGuide = async (id) => {
    const response = await api.delete(`/dokumentasi/panduan/${id}`);
    return response.data;
};

export const incrementViewCount = async (id) => {
    const response = await api.get(`/dokumentasi/panduan/${id}`);
    return response.data;
};

export const downloadGuide = async (id) => {
    const response = await api.get(`/dokumentasi/panduan/${id}/download`, { 
        responseType: 'blob' 
    });
    return response;
};
