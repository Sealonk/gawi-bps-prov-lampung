import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

const basePath = '/master/bank-accounts';

export const getBankAccountList = async (params) => {
  const response = await api.get(basePath, { params });
  return response.data;
};

export const createBankAccount = async (data) => {
  const response = await api.post(basePath, encodePayload(data));
  return response.data;
};

export const updateBankAccount = async (id, data) => {
  const response = await api.put(`${basePath}/${id}`, encodePayload(data));
  return response.data;
};

export const deleteBankAccount = async (id) => {
  const response = await api.delete(`${basePath}/${id}`);
  return response.data;
};

export const exportBankAccount = async (data) => {
  const response = await api.post(`${basePath}/export`, encodePayload(data), {
    responseType: 'blob'
  });
  return response;
};

export const importBankAccount = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post(`${basePath}/import`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

