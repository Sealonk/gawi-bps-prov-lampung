import api from '../lib/axios';

// ==========================================
// 1. BMN Barang (Monitoring & Pengelolaan Aset)
// ==========================================

export const getBmnBarangs = async (params) => {
    const response = await api.get('/bmn/barangs', { params });
    return response.data;
};

export const getBmnBarangSummary = async (params) => {
    const response = await api.get('/bmn/barangs/summary', { params });
    return response.data;
};

export const getBmnBarang = async (id) => {
    const response = await api.get(`/bmn/barangs/${id}`);
    return response.data;
};

export const createBmnBarang = async (formData) => {
    const isFormData = formData instanceof FormData;
    const response = await api.post('/bmn/barangs', formData, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return response.data;
};

export const updateBmnBarang = async (id, data) => {
    if (data instanceof FormData) {
        // Gunakan POST dengan _method=PUT agar PHP Laravel dapat memproses upload file (multipart)
        if (!data.has('_method')) {
            data.append('_method', 'PUT');
        }
        const response = await api.post(`/bmn/barangs/${id}`, data, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    } else {
        const response = await api.put(`/bmn/barangs/${id}`, data);
        return response.data;
    }
};

export const deleteBmnBarang = async (id) => {
    const response = await api.delete(`/bmn/barangs/${id}`);
    return response.data;
};

export const exportBmnBarangs = async (params) => {
    const response = await api.get('/bmn/barangs/export', { params });
    return response.data;
};

export const checkBmnClearance = async (params) => {
    const response = await api.get('/bmn/barangs/clearance', { params });
    return response.data;
};

// ==========================================
// 2. BMN Pengajuan (Peminjaman / BAST / Pemeliharaan / Pengadaan)
// ==========================================

export const getBmnPengajuans = async (params) => {
    const response = await api.get('/bmn/pengajuans', { params });
    return response.data;
};

export const getBmnPengajuanSummary = async (params) => {
    const response = await api.get('/bmn/pengajuans/summary', { params });
    return response.data;
};

export const getBmnPengajuan = async (id) => {
    const response = await api.get(`/bmn/pengajuans/${id}`);
    return response.data;
};

export const createBmnPengajuan = async (formData) => {
    const isFormData = formData instanceof FormData;
    const response = await api.post('/bmn/pengajuans', formData, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return response.data;
};

export const updateBmnPengajuan = async (id, data) => {
    if (data instanceof FormData) {
        if (!data.has('_method')) {
            data.append('_method', 'PUT');
        }
        const response = await api.post(`/bmn/pengajuans/${id}`, data, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    } else {
        const response = await api.put(`/bmn/pengajuans/${id}`, data);
        return response.data;
    }
};

export const approveBmnPengajuan = async (id, data) => {
    const isFormData = data instanceof FormData;
    const response = await api.post(`/bmn/pengajuans/${id}/approve`, data, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return response.data;
};

export const rejectBmnPengajuan = async (id, data) => {
    const response = await api.post(`/bmn/pengajuans/${id}/reject`, data);
    return response.data;
};

export const completeBmnPengajuan = async (id) => {
    const response = await api.post(`/bmn/pengajuans/${id}/complete`);
    return response.data;
};

export const deleteBmnPengajuan = async (id) => {
    const response = await api.delete(`/bmn/pengajuans/${id}`);
    return response.data;
};

export const downloadBmnPengajuanTemplate = async () => {
    const response = await api.get('/bmn/pengajuans/template', {
        responseType: 'blob',
    });
    return response;
};

export const importBmnPengajuan = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/bmn/pengajuans/import', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};
