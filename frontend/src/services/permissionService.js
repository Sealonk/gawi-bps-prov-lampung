import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

const ENDPOINT = '/pengaturan/permissions';

export const getPermissions = async (params) => {
    const response = await api.get(ENDPOINT, { params });
    return response.data;
};

export const createPermission = async (data) => {
    const response = await api.post(ENDPOINT, encodePayload(data));
    return response.data;
};

export const updatePermission = async (id, data) => {
    const response = await api.put(`${ENDPOINT}/${id}`, encodePayload(data));
    return response.data;
};

export const deletePermission = async (id) => {
    const response = await api.delete(`${ENDPOINT}/${id}`);
    return response.data;
};
