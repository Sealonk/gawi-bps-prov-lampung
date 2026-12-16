import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

export const getDiscussions = async (params) => {
    const response = await api.get('/dokumentasi/diskusi', { params });
    return response.data;
};

export const getDiscussionDetail = async (id) => {
    const response = await api.get(`/dokumentasi/diskusi/${id}`);
    return response.data;
};

export const createDiscussion = async (data) => {
    const response = await api.post('/dokumentasi/diskusi', encodePayload(data));
    return response.data;
};

export const replyDiscussion = async (parentId, data) => {
    const response = await api.post(`/dokumentasi/diskusi/${parentId}/reply`, encodePayload(data));    
    return response.data;
};

export const voteDiscussion = async (id, voteType) => {
    const response = await api.post(`/dokumentasi/diskusi/${id}/vote`, encodePayload({ vote_type: voteType }));
    return response.data;
};

export const deleteDiscussion = async (id) => {
    const response = await api.delete(`/dokumentasi/diskusi/${id}`);
    return response.data;
};
