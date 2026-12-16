import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

const ENDPOINT = '/pengaturan/roles';
export const rolesQueryKey = ['pengaturan', 'roles'];
export const rolesQuery = (params) => ({
  queryKey: [...rolesQueryKey, params],
  queryFn: () => getRoles(params),
  staleTime: 10 * 60 * 1000,
});

export const getRoles = async (params) => {
    const response = await api.get(ENDPOINT, { params });
    return response.data;
};

export const createRole = async (data) => {
    const response = await api.post(ENDPOINT, encodePayload(data));
    return response.data;
};

export const updateRole = async (id, data) => {
    const response = await api.put(`${ENDPOINT}/${id}`, encodePayload(data));
    return response.data;
};

export const deleteRole = async (id) => {
    const response = await api.delete(`${ENDPOINT}/${id}`);
    return response.data;
};
