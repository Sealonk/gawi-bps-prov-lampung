import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

const ENDPOINT = '/pengaturan/cadangan-data';

export const getBackups = async (params) => {
  return await api.get(ENDPOINT, { params });
};

export const createBackup = async (data) => {
  return await api.post(ENDPOINT, encodePayload(data));
};

export const uploadBackup = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return await api.post(`${ENDPOINT}/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export const restoreBackup = async (filename) => {
  return await api.post(`${ENDPOINT}/restore`, encodePayload({ filename }));
};

export const deleteBackup = async (filename) => {
  return await api.delete(`${ENDPOINT}/${filename}`);
};

export const downloadBackup = async (filename) => {
  const response = await api.get(`${ENDPOINT}/${filename}/download`, {
    responseType: 'blob',
  });
  return response;
};
