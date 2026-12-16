import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { 
  Plus, 
  Search, 
  Pencil, 
  Trash2, 
  ChevronUp, 
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Shield,
  ShieldCheck,
  Layers,
  Crown,
  UserCog,
  Users
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import Input from '../../components/ui/Input';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import ActionDropdown from '../../components/ui/ActionDropdown';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { showAlert } from '../../lib/sweetalert';
import { 
  rolesQuery,
  rolesQueryKey,
  createRole, 
  updateRole, 
  deleteRole 
} from '../../services/roleService';
import { getPermissions } from '../../services/permissionService';
import { useAuth } from '../../contexts/AuthContext';

const DEFAULT_ROLES_CONFIG = [
  // Superadmins
  { name: 'general-superadmin', description: 'Super Admin General', excluded: [] },
  { name: 'perjadin-superadmin', description: 'Super Admin Perjalanan Dinas', excluded: [] },
  { name: 'zoom-superadmin', description: 'Super Admin Zoom', excluded: [] },

  // Admins
  { 
    name: 'general-admin', 
    description: 'Admin General', 
    excluded: [
      'pengaturan.role', 
      'pengaturan.permission', 
      'pengaturan.backup-restore'
    ] 
  },
  { 
    name: 'perjadin-admin', 
    description: 'Admin Perjalanan Dinas', 
    excluded: [
      'pengaturan.role', 
      'pengaturan.permission', 
      'pengaturan.backup-restore'
    ] 
  },
  { 
    name: 'zoom-admin', 
    description: 'Admin Zoom', 
    excluded: [
      'pengaturan.role', 
      'pengaturan.permission', 
      'pengaturan.backup-restore'
    ] 
  },

  // Kepala
  {
    name: 'general-kepala',
    description: 'Kepala General',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master', 
      'perjalanan-dinas.surat-tugas',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'perjadin-kepala',
    description: 'Kepala Perjalanan Dinas',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master',
      'perjalanan-dinas.surat-tugas',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'zoom-kepala',
    description: 'Kepala Zoom',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master',
      'perjalanan-dinas.surat-tugas',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },

  // Supervisor
  {
    name: 'general-supervisor',
    description: 'Supervisor General',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      
      // Master Exclusions (Allow View)
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      
      // Master Exclusions (Full)
      'master.pengguna',
      'master.zoom-account',
      
      // Perjadin Exclusions
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'perjadin-supervisor',
    description: 'Supervisor Perjalanan Dinas',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },

  // Operator
  {
    name: 'general-operator',
    description: 'Operator General',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'perjadin-operator',
    description: 'Operator Perjalanan Dinas',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'zoom-operator',
    description: 'Operator Zoom',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },

  // Dokumen Roles
  {
    name: 'dokumen-superadmin',
    description: 'Super Admin Dokumen',
    excluded: []
  },
  {
    name: 'dokumen-admin',
    description: 'Admin Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore'
    ]
  },
  {
    name: 'dokumen-kepala',
    description: 'Kepala Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account'
    ]
  },
  {
    name: 'dokumen-arsiparis',
    description: 'Arsiparis Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account'
    ]
  },
  {
    name: 'dokumen-operator',
    description: 'Operator Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account'
    ]
  }
];

const PermissionAccordion = ({ title, permissions, selectedPermissions, onToggle }) => {
  const [isOpen, setIsOpen] = useState(false);

  const someSelected = permissions.some(p => selectedPermissions.includes(p.id));

  return (
    <div className="border-b border-gray-200 dark:border-gray-700 last:border-b-0">
      <Button
        type="button"
        intent="neutral"
        leftIcon={null}
        className="w-full px-4 justify-between bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200 capitalize">
            {title.replace(/\./g, ' ')}
          </span>
          {someSelected && (
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              {permissions.filter(p => selectedPermissions.includes(p.id)).length} terpilih
            </span>
          )}
        </div>
        {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </Button>
      
      {isOpen && (
        <div className="p-4 bg-white dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {permissions.map((p) => (
            <label key={p.id} className="flex items-start gap-2 cursor-pointer group">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  className="peer h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700"
                  checked={selectedPermissions.includes(p.id)}
                  onChange={() => onToggle(p.id)}
                />
              </div>
              <span className="text-sm text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                {p.name}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

const Roles = () => {
  const queryClient = useQueryClient();
  const invalidateRoles = () => queryClient.invalidateQueries({ queryKey: rolesQueryKey });
  const { hasPermission } = useAuth();
  // State
  const [data, setData] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sort, setSort] = useState({ key: 'id', order: 'asc' });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    lastPage: 1
  });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit'
  const [formData, setFormData] = useState({ 
    name: '', 
    description: '',
    guard_name: 'web',
    permissions: []
  });

  // Fetch Permissions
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

  // Fetch Data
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
      
      const result = await queryClient.fetchQuery(rolesQuery(params));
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
      // Reset pagination on error or 404
      setPagination(prev => ({
        ...prev,
        page: 1,
        total: 0,
        lastPage: 1
      }));
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, sort]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handlers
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

  const handleGenerateDefaults = async () => {
    const result = await showAlert.confirm(
      'Generate Default Roles?',
      'Ini akan menambahkan atau memperbarui role bawaan sistem (Superadmin, Admin, Kepala, Supervisor, Operator) beserta permission-nya.'
    );

    if (result.isConfirmed) {
      setLoading(true);
      try {
        // 1. Get all permissions first
        const permRes = await getPermissions({ limit: 1000 });
        const allPerms = permRes.data?.data || permRes.data || [];
        
        // 2. Get existing roles to check for updates vs creates
        const roleRes = await queryClient.fetchQuery(rolesQuery({ limit: 1000 }));
        const existingRolesData = roleRes.data?.data || roleRes.data || [];
        const existingRolesMap = existingRolesData.reduce((acc, role) => {
          acc[role.name] = role;
          return acc;
        }, {});
        
        let createdCount = 0;
        let updatedCount = 0;
        
        for (const roleConfig of DEFAULT_ROLES_CONFIG) {
          // Filter permissions
          const rolePermissions = allPerms.filter(p => {
            // Check if permission starts with any of the excluded prefixes
            return !roleConfig.excluded.some(prefix => p.name.startsWith(prefix));
          }).map(p => p.id);

          if (existingRolesMap[roleConfig.name]) {
            // Update existing role
            const roleId = existingRolesMap[roleConfig.name].id;
            await updateRole(roleId, {
              name: roleConfig.name,
              description: roleConfig.description,
              guard_name: 'web',
              permissions: rolePermissions
            });
            updatedCount++;
          } else {
            // Create new role
            await createRole({
              name: roleConfig.name,
              description: roleConfig.description,
              guard_name: 'web',
              permissions: rolePermissions
            });
            createdCount++;
          }
        }
        
        await invalidateRoles();
        showAlert.success(`Selesai! ${createdCount} role baru, ${updatedCount} role diperbarui.`);
        fetchData();
      } catch (error) {
        console.error('Generate failed:', error);
        showAlert.error('Gagal generate roles');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAdd = () => {
    setModalMode('add');
    setFormData({ 
      name: '', 
      description: '',
      guard_name: 'web',
      permissions: []
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    // Map existing permissions to their IDs
    const currentPermissionIds = item.permissions ? item.permissions.map(p => p.id) : [];
    setFormData({ 
      ...item,
      permissions: currentPermissionIds
    });
    setIsModalOpen(true);
  };

  const handlePermissionToggle = (permissionId) => {
    setFormData(prev => {
      const currentPermissions = prev.permissions || [];
      if (currentPermissions.includes(permissionId)) {
        return {
          ...prev,
          permissions: currentPermissions.filter(id => id !== permissionId)
        };
      } else {
        return {
          ...prev,
          permissions: [...currentPermissions, permissionId]
        };
      }
    });
  };

  // Group permissions logic
  const getGroupedPermissions = () => {
    const groups = {};
    allPermissions.forEach(p => {
      const parts = p.name.split('.');
      // Use parts before the last dot as category, or 'Lainnya' if no dot
      const groupName = parts.length > 1 ? parts.slice(0, -1).join('.') : 'Lainnya';
      
      if (!groups[groupName]) {
        groups[groupName] = [];
      }
      groups[groupName].push(p);
    });
    return groups;
  };

  const groupedPermissions = getGroupedPermissions();
  const sortedGroupKeys = Object.keys(groupedPermissions).sort();

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Role ${item.name} akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deleteRole(item.id);
        await invalidateRoles();
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch (error) {
        console.error('Delete failed:', error);
        showAlert.error('Gagal menghapus data');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (modalMode === 'add') {
        await createRole(formData);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateRole(formData.id, formData);
        showAlert.success('Data berhasil diperbarui');
      }
      
      setIsModalOpen(false);
      await invalidateRoles();
      fetchData();
    } catch (error) {
      console.error('Submit failed:', error);
      showAlert.error('Gagal menyimpan data: ' + (error.response?.data?.message || error.message));
    }
  };

  const getRoleCategory = (roleName) => {
    const normalized = String(roleName || '').toLowerCase();
    if (normalized.includes('superadmin')) return 'superadmin';
    if (normalized.includes('admin')) return 'admin';
    return 'lainnya';
  };

  const { summaryTabs, filteredData } = useMemo(() => {
    const counts = { all: data.length, superadmin: 0, admin: 0, lainnya: 0 };
    data.forEach((item) => {
      counts[getRoleCategory(item.name)] += 1;
    });

    const tabs = [
      {
        key: 'all',
        label: 'Semua',
        count: counts.all,
        icon: <Layers size={14} />,
        variant: 'emerald',
      },
      {
        key: 'superadmin',
        label: 'Superadmin',
        count: counts.superadmin,
        icon: <Crown size={14} />,
        variant: 'violet',
      },
      {
        key: 'admin',
        label: 'Admin',
        count: counts.admin,
        icon: <UserCog size={14} />,
        variant: 'blue',
      },
      {
        key: 'lainnya',
        label: 'Operator / Lainnya',
        count: counts.lainnya,
        icon: <Users size={14} />,
        variant: 'slate',
      },
    ];

    const filtered =
      activeCategory === 'all'
        ? data
        : data.filter((item) => getRoleCategory(item.name) === activeCategory);

    return { summaryTabs: tabs, filteredData: filtered };
  }, [data, activeCategory]);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Shield size={22} />}
          title="Management Roles"
          subtitle="Kelola role pengguna aplikasi."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Pengaturan', to: '#' },
            { label: 'Otorisasi', to: '#' },
            { label: 'Roles', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={activeCategory}
            onChange={(key) => {
              setActiveCategory(key);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
          />

          {/* Toolbar */}
          <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="relative w-full md:w-64 h-10">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
              <Input
                type="text"
                placeholder="Cari role..."
                value={search}
                onChange={handleSearch}
                className="pl-10 pr-4 h-10 dark:bg-gray-800 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap gap-2 w-full lg:w-auto justify-start lg:justify-end">
              {hasPermission('pengaturan.role.create') && (
                <ActionDropdown
                  label="Aksi"
                  items={[
                    {
                      key: 'add',
                      label: 'Tambah Role',
                      icon: <Plus size={16} className="text-emerald-600" />,
                      onClick: handleAdd,
                    },
                    {
                      key: 'generate',
                      label: 'Generate Defaults',
                      icon: <ShieldCheck size={16} className="text-indigo-600" />,
                      onClick: handleGenerateDefaults,
                    },
                  ]}
                />
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-black-500 uppercase bg-gray-50 dark:bg-gray-800 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-2 font-semibold tracking-wider">No</th>
                  <th 
                    className="px-4 py-2 font-semibold tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-2">
                      Nama Role
                      <span className="text-gray-400">
                      {sort.key === 'name' && (
                        sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                      )}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-2 font-semibold tracking-wider">Deskripsi</th>
                  <th className="px-4 py-2 font-semibold tracking-wider text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                      <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div></td>
                      <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                      <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></td>
                      <td className="px-4 py-2"><div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded mx-auto"></div></td>
                    </tr>
                  ))
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Shield size={32} className="text-gray-300" />
                        <p>Tidak ada data role ditemukan</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item, index) => (
                    <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.name}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.description || '-'}</td>
                      <td className="px-4 py-2">
                        <div className="flex justify-center gap-2">
                          {hasPermission('pengaturan.role.update') && (
                            <Button
                              intent="edit"
                              onClick={() => handleEdit(item)}
                              title="Edit"
                            >
                              <Pencil size={20} />
                            </Button>
                          )}
                          {hasPermission('pengaturan.role.delete') && (
                            <Button
                              intent="delete"
                              onClick={() => handleDelete(item)}
                              title="Hapus"
                            >
                              <Trash2 size={20} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            pagination={pagination}
            onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
          />
        </Card>

        {/* Modal Form */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={modalMode === 'add' ? 'Tambah Role' : 'Edit Role'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nama Role <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="dark:bg-gray-700 dark:text-white"
                placeholder="Contoh: Administrator"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Deskripsi
              </label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
                placeholder="Deskripsi singkat role..."
                rows="3"
              />
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Permissions
              </label>
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                {sortedGroupKeys.length === 0 ? (
                   <div className="p-4 text-center text-gray-500 text-sm">Belum ada permission tersedia.</div>
                ) : (
                  sortedGroupKeys.map((group) => (
                    <PermissionAccordion 
                      key={group} 
                      title={group} 
                      permissions={groupedPermissions[group]}
                      selectedPermissions={formData.permissions || []}
                      onToggle={handlePermissionToggle}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" intent="submit">
                Simpan
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  );
};

export default Roles;
