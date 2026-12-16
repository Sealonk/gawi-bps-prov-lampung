import { useState, useEffect, useCallback, useMemo } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import { getRoles, createRole, updateRole, deleteRole } from '../../../../services/roleService';
import { getPermissions } from '../../../../services/permissionService';
import { DEFAULT_ROLES_CONFIG } from '../constants/defaultRolesConfig';

/**
 * Custom Hook useRoles
 * Mengelola logic data fetching, modal add/edit role, filtering, pagination, dan default generation
 */
export const useRoles = () => {
    const [data, setData] = useState([]);
    const [allPermissions, setAllPermissions] = useState([]);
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
        guard_name: 'web',
        permissions: []
    });

    useEffect(() => {
        const fetchAllPermissions = async () => {
            try {
                const res = await getPermissions({ limit: 1000 });
                setAllPermissions(res.data?.data || res.data || []);
            } catch (error) {
                console.error('Failed to fetch permissions', error);
            }
        };
        fetchAllPermissions();
    }, []);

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

            const result = await getRoles(params);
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
            console.error('Failed to fetch roles:', error);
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

    const groupedPermissions = useMemo(() => {
        const groups = {};
        allPermissions.forEach(p => {
            const parts = p.name.split('.');
            const groupName = parts.length > 1 ? parts.slice(0, 2).join('.') : parts[0];
            if (!groups[groupName]) {
                groups[groupName] = [];
            }
            groups[groupName].push(p);
        });
        return groups;
    }, [allPermissions]);

    const handleTogglePermission = (id) => {
        setFormData(prev => {
            const exists = prev.permissions.includes(id);
            return {
                ...prev,
                permissions: exists
                    ? prev.permissions.filter(pId => pId !== id)
                    : [...prev.permissions, id]
            };
        });
    };

    const handleSelectAll = () => {
        setFormData(prev => ({
            ...prev,
            permissions: allPermissions.map(p => p.id)
        }));
    };

    const handleDeselectAll = () => {
        setFormData(prev => ({ ...prev, permissions: [] }));
    };

    const handleOpenAdd = () => {
        setModalMode('add');
        setFormData({ name: '', description: '', guard_name: 'web', permissions: [] });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (role) => {
        setModalMode('edit');
        setFormData({
            id: role.id,
            name: role.name,
            description: role.description || '',
            guard_name: role.guard_name || 'web',
            permissions: (role.permissions || []).map(p => p.id)
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (role) => {
        const result = await showAlert.confirm(
            'Hapus Role?',
            `Apakah Anda yakin ingin menghapus role "${role.name}"? Pengguna dengan role ini akan kehilangan hak akses terkait.`
        );

        if (result.isConfirmed) {
            setLoading(true);
            try {
                await deleteRole(role.id);
                showAlert.success('Role berhasil dihapus');
                fetchData();
            } catch (error) {
                showAlert.error(error.response?.data?.message || 'Gagal menghapus role');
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
                await createRole(formData);
                showAlert.success('Role berhasil ditambahkan');
            } else {
                await updateRole(formData.id, formData);
                showAlert.success('Role berhasil diperbarui');
            }
            setIsModalOpen(false);
            fetchData();
        } catch (error) {
            showAlert.error(error.response?.data?.message || 'Gagal menyimpan role');
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateDefaults = async () => {
        const result = await showAlert.confirm(
            'Generate Default Roles?',
            'Ini akan menambahkan atau memperbarui role bawaan sistem beserta permission-nya.'
        );

        if (result.isConfirmed) {
            setLoading(true);
            try {
                const permRes = await getPermissions({ limit: 1000 });
                const allPerms = permRes.data?.data || permRes.data || [];

                const roleRes = await getRoles({ limit: 1000 });
                const existingRolesData = roleRes.data?.data || roleRes.data || [];
                const existingRolesMap = existingRolesData.reduce((acc, role) => {
                    acc[role.name] = role;
                    return acc;
                }, {});

                for (const roleConfig of DEFAULT_ROLES_CONFIG) {
                    const rolePermissions = allPerms.filter(p => {
                        return !roleConfig.excluded.some(prefix => p.name.startsWith(prefix));
                    }).map(p => p.id);

                    if (existingRolesMap[roleConfig.name]) {
                        await updateRole(existingRolesMap[roleConfig.name].id, {
                            name: roleConfig.name,
                            description: roleConfig.description,
                            permissions: rolePermissions
                        });
                    } else {
                        await createRole({
                            name: roleConfig.name,
                            description: roleConfig.description,
                            guard_name: 'web',
                            permissions: rolePermissions
                        });
                    }
                }

                showAlert.success('Default roles berhasil dibuat / diperbarui');
                fetchData();
            } catch (error) {
                showAlert.error('Gagal generate default roles: ' + (error.message || 'Error'));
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
        groupedPermissions,
        handleSort,
        handleSearch,
        handleTogglePermission,
        handleSelectAll,
        handleDeselectAll,
        handleOpenAdd,
        handleOpenEdit,
        handleDelete,
        handleSubmit,
        handleGenerateDefaults,
    };
};

export default useRoles;
