import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

const ENDPOINT = '/auth/profil';

export const getProfile = async () => {
    const response = await api.get(ENDPOINT);
    return response.data;
};

export const updateProfile = async (data) => {
    const response = await api.put(ENDPOINT, encodePayload(data));
    return response.data;
};

export const updatePassword = async (data) => {
    const response = await api.put(`${ENDPOINT}/password`, encodePayload(data));
    return response.data;
};
