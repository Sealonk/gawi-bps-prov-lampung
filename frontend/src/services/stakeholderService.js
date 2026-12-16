import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getStakeholderList = async (params) => {
    const response = await api.get('/master/stakeholder', { params });
    return response.data;
};

export const lookupStakeholder = async (params) => {
    const finalParams = { ...(params || {}) };
    if (!('active_only' in finalParams)) {
        finalParams.active_only = 1;
    }
    const response = await api.get('/master/lookup/stakeholder', { params: finalParams });
    return response.data;
};

export const lookupUnifiedPersonil = async (params) => {
    const response = await api.get('/master/lookup/personil', { params });
    return response.data;
};

export const createStakeholder = async (data) => {
    const response = await api.post('/master/stakeholder', encodePayload(data));
    return response.data;
};

export const updateStakeholder = async (id, data) => {
    const response = await api.put(`/master/stakeholder/${id}`, encodePayload(data));
    return response.data;
};

export const deleteStakeholder = async (id) => {
    const response = await api.delete(`/master/stakeholder/${id}`);
    return response.data;
};

export const importStakeholder = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/master/stakeholder/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};
