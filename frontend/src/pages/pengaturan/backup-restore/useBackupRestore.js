import { useState, useEffect, useCallback } from 'react';
import { getBackups, createBackup, restoreBackup, deleteBackup, downloadBackup } from '../../../services/backupService';
import { showAlert } from '../../../lib/sweetalert';

export const formatBytes = (bytes, decimals = 2) => {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)).toLocaleString('id-ID') + ' ' + sizes[i];
};

export const parseJakartaDate = (str) => {
    if (!str) return null;
    const m = String(str).match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const h = Number(m[4]);
    const mi = Number(m[5]);
    const s = Number(m[6]);
    return new Date(Date.UTC(y, mo, d, h - 7, mi, s));
};

export const getBackupDate = (item) => {
    if (item.created_at) {
        const d = parseJakartaDate(item.created_at);
        if (d && !isNaN(d.getTime())) return d;
    }
    if (item.last_modified) {
        const d = parseJakartaDate(item.last_modified);
        if (d && !isNaN(d.getTime())) return d;
    }
    const match = item.filename?.match(/backup-(?:structure|database)-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})/);
    if (match) {
        const y = Number(match[1]);
        const mo = Number(match[2]) - 1;
        const d = Number(match[3]);
        const h = Number(match[4]);
        const mi = Number(match[5]);
        const s = Number(match[6]);
        return new Date(Date.UTC(y, mo, d, h - 7, mi, s));
    }
    return null;
};

/**
 * Custom Hook useBackupRestore
 * Menangani pemanggilan API cadangan, paginasi, pencarian, dan aksi restore/delete/download
 */
export const useBackupRestore = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState({ key: 'created_at', order: 'desc' });
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        lastPage: 1
    });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState('create');
    const [selectedBackup, setSelectedBackup] = useState(null);
    const [backupType, setBackupType] = useState('database');

    const fetchBackups = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getBackups({ 
                page: pagination.page, 
                limit: pagination.limit, 
                search, 
                sort: sort.key, 
                order: sort.order 
            });
            
            const top = res.data || res;
            let meta = null;
            let items = [];
            if (Array.isArray(top)) {
                items = top;
            } else if (top && Array.isArray(top.data)) {
                items = top.data;
                meta = top.meta || top.pagination || null;
            } else if (top && top.data && Array.isArray(top.data.data)) {
                items = top.data.data;
                meta = top.data;
            }

            if (meta && (meta.current_page || meta.total || meta.last_page)) {
                setPagination(prev => ({
                    ...prev,
                    total: meta.total ?? items.length,
                    page: meta.current_page || prev.page,
                    limit: meta.per_page || prev.limit,
                    lastPage: meta.last_page || Math.ceil((meta.total ?? items.length) / (meta.per_page || prev.limit))
                }));
                setData(items);
            } else {
                const filtered = items.filter(item =>
                    item.filename.toLowerCase().includes(search.toLowerCase())
                );
                
                filtered.sort((a, b) => {
                    const aVal = a[sort.key];
                    const bVal = b[sort.key];
                    if (sort.order === 'asc') return aVal > bVal ? 1 : -1;
                    return aVal < bVal ? 1 : -1;
                });

                setPagination(prev => ({ ...prev, total: filtered.length }));
                const start = (pagination.page - 1) * pagination.limit;
                setData(filtered.slice(start, start + pagination.limit));
            }
        } catch (error) {
            console.error('Failed to fetch backups', error);
            setData([]);
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.limit, search, sort]);

    useEffect(() => {
        fetchBackups();
    }, [fetchBackups]);

    const handleSort = (key) => {
        setSort(prev => ({
            key,
            order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
        }));
    };

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const openModal = (type, item = null) => {
        setModalType(type);
        setSelectedBackup(item);
        setIsModalOpen(true);
    };

    const handleCreateBackup = async () => {
        try {
            await createBackup({ type: backupType });
            showAlert.success('Proses backup berhasil dibuat');
            setIsModalOpen(false);
            fetchBackups();
        } catch {
            showAlert.error('Gagal membuat backup');
        }
    };

    const handleRestore = async () => {
        try {
            await restoreBackup(selectedBackup.filename);
            showAlert.success('Proses restore database berhasil');
            setIsModalOpen(false);
        } catch {
            showAlert.error('Gagal melakukan restore');
        }
    };

    const handleDelete = async () => {
        try {
            await deleteBackup(selectedBackup.filename);
            showAlert.success('Berkas backup berhasil dihapus');
            setIsModalOpen(false);
            fetchBackups();
        } catch {
            showAlert.error('Gagal menghapus backup');
        }
    };

    const handleDownload = async (item) => {
        try {
            const response = await downloadBackup(item.filename);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', item.filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch {
            showAlert.error('Gagal mengunduh backup');
        }
    };

    return {
        data,
        loading,
        search,
        sort,
        pagination,
        setPagination,
        isModalOpen,
        setIsModalOpen,
        modalType,
        selectedBackup,
        backupType,
        setBackupType,
        fetchBackups,
        handleSort,
        handleSearch,
        openModal,
        handleCreateBackup,
        handleRestore,
        handleDelete,
        handleDownload
    };
};
