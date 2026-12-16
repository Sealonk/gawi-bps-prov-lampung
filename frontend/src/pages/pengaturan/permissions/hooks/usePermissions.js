import { useState, useEffect, useCallback } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import { getPermissions, createPermission, updatePermission, deletePermission } from '../../../../services/permissionService';
import { DEFAULT_PERMISSIONS } from '../constants/defaultPermissions';

/**
 * Custom Hook usePermissions
 * Mengelola logic data fetching, modal, search, pagination, dan default permissions generation
 */
export const usePermissions = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState({ key: 'id', order: 'asc' });
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        lastPage: 1
    });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('add');
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        guard_name: 'web'
    });

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.page,
                limit: pagination.limit,
                search: search,
                sort_by: sort.key,
                sort_order: sort.order
            };

            const result = await getPermissions(params);
            const responseData = result.data || {};
            const items = responseData.data || [];

            setPagination(prev => ({
                ...prev,
                page: responseData.current_page || 1,
                limit: responseData.per_page || 10,
                total: responseData.total || 0,
                lastPage: responseData.last_page || 1
            }));
            setData(items);
        } catch (error) {
            console.error('Failed to fetch permissions:', error);
            setPagination(prev => ({ ...prev, page: 1, total: 0, lastPage: 1 }));
            setData([]);
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.limit, search, sort]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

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

    const handleOpenAdd = () => {
        setModalMode('add');
        setFormData({ name: '', description: '', guard_name: 'web' });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (permission) => {
        setModalMode('edit');
        setFormData({
            id: permission.id,
            name: permission.name,
            description: permission.description || '',
            guard_name: permission.guard_name || 'web'
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (permission) => {
        const result = await showAlert.confirm(
            'Hapus Permission?',
            `Apakah Anda yakin ingin menghapus permission "${permission.name}"?`
        );

        if (result.isConfirmed) {
            setLoading(true);
            try {
                await deletePermission(permission.id);
                showAlert.success('Permission berhasil dihapus');
                fetchData();
            } catch (error) {
                showAlert.error(error.response?.data?.message || 'Gagal menghapus permission');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (modalMode === 'add') {
                await createPermission(formData);
                showAlert.success('Permission berhasil ditambahkan');
            } else {
                await updatePermission(formData.id, formData);
                showAlert.success('Permission berhasil diperbarui');
            }
            setIsModalOpen(false);
            fetchData();
        } catch (error) {
            showAlert.error(error.response?.data?.message || 'Gagal menyimpan permission');
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateDefaults = async () => {
        const result = await showAlert.confirm(
            'Generate Default Permissions?',
            'Ini akan menambahkan permissions bawaan sistem yang belum terdaftar di database.'
        );

        if (result.isConfirmed) {
            setLoading(true);
            try {
                const res = await getPermissions({ limit: 1000 });
                const existingPerms = res.data?.data || res.data || [];
                const existingNames = new Set(existingPerms.map(p => p.name));

                let createdCount = 0;
                for (const perm of DEFAULT_PERMISSIONS) {
                    if (!existingNames.has(perm.name)) {
                        await createPermission({
                            name: perm.name,
                            description: perm.description,
                            guard_name: 'web'
                        });
                        createdCount++;
                    }
                }

                showAlert.success(`Proses selesai. ${createdCount} permissions baru berhasil ditambahkan.`);
                fetchData();
            } catch (error) {
                showAlert.error('Gagal generate default permissions: ' + (error.message || 'Error'));
            } finally {
                setLoading(false);
            }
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
        modalMode,
        formData,
        setFormData,
        handleSort,
        handleSearch,
        handleOpenAdd,
        handleOpenEdit,
        handleDelete,
        handleSubmit,
        handleGenerateDefaults,
    };
};

export default usePermissions;
