import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { rolesQueryKey } from '../../services/roleService';
import { 
  Plus, 
  Search, 
  Pencil, 
  Trash2, 
  ChevronUp, 
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Key,
  ShieldCheck,
  Layers,
  FolderKey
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
import { useAuth } from '../../contexts/AuthContext';
import { showAlert } from '../../lib/sweetalert';
import { 
  getPermissions, 
  createPermission, 
  updatePermission, 
  deletePermission 
} from '../../services/permissionService';

const DEFAULT_PERMISSIONS = [
  // Dashboard
  { name: 'dashboard.view-any', description: 'Melihat dashboard' },

  // Master: Satuan Kerja
  { name: 'master.satuan-kerja.view-any', description: 'Melihat daftar satuan kerja' },
  { name: 'master.satuan-kerja.view', description: 'Melihat detail satuan kerja' },
  { name: 'master.satuan-kerja.create', description: 'Menambah satuan kerja' },
  { name: 'master.satuan-kerja.update', description: 'Mengubah satuan kerja' },
  { name: 'master.satuan-kerja.delete', description: 'Menghapus satuan kerja' },
  { name: 'master.satuan-kerja.import', description: 'Import satuan kerja' },
  { name: 'master.satuan-kerja.export', description: 'Export satuan kerja' },

  // Master: Tim Kerja
  { name: 'master.tim-kerja.view-any', description: 'Melihat daftar tim kerja' },
  { name: 'master.tim-kerja.view', description: 'Melihat detail tim kerja' },
  { name: 'master.tim-kerja.create', description: 'Menambah tim kerja' },
  { name: 'master.tim-kerja.update', description: 'Mengubah tim kerja' },
  { name: 'master.tim-kerja.delete', description: 'Menghapus tim kerja' },
  { name: 'master.tim-kerja.import', description: 'Import tim kerja' },
  { name: 'master.tim-kerja.export', description: 'Export tim kerja' },

  // Master: Pegawai
  { name: 'master.pegawai.view-any', description: 'Melihat daftar pegawai' },
  { name: 'master.pegawai.view', description: 'Melihat detail pegawai' },
  { name: 'master.pegawai.create', description: 'Menambah pegawai' },
  { name: 'master.pegawai.update', description: 'Mengubah pegawai' },
  { name: 'master.pegawai.delete', description: 'Menghapus pegawai' },
  { name: 'master.pegawai.import', description: 'Import pegawai' },
  { name: 'master.pegawai.export', description: 'Export pegawai' },

  // Master: Mitra
  { name: 'master.mitra.view-any', description: 'Melihat daftar mitra' },
  { name: 'master.mitra.view', description: 'Melihat detail mitra' },
  { name: 'master.mitra.create', description: 'Menambah mitra' },
  { name: 'master.mitra.update', description: 'Mengubah mitra' },
  { name: 'master.mitra.delete', description: 'Menghapus mitra' },
  { name: 'master.mitra.import', description: 'Import mitra' },
  { name: 'master.mitra.export', description: 'Export mitra' },

  // Master: Akun Zoom (zoom-account)
  { name: 'master.zoom-account.view-any', description: 'Melihat daftar akun zoom' },
  { name: 'master.zoom-account.view', description: 'Melihat detail akun zoom' },
  { name: 'master.zoom-account.create', description: 'Menambah akun zoom' },
  { name: 'master.zoom-account.update', description: 'Mengubah akun zoom' },
  { name: 'master.zoom-account.delete', description: 'Menghapus akun zoom' },
  { name: 'master.zoom-account.import', description: 'Import akun zoom' },
  { name: 'master.zoom-account.export', description: 'Export akun zoom' },

  // Master: Pengguna
  { name: 'master.pengguna.view-any', description: 'Melihat daftar pengguna' },
  { name: 'master.pengguna.view', description: 'Melihat detail pengguna' },
  { name: 'master.pengguna.create', description: 'Menambah pengguna' },
  { name: 'master.pengguna.update', description: 'Mengubah pengguna' },
  { name: 'master.pengguna.delete', description: 'Menghapus pengguna' },
  { name: 'master.pengguna.import', description: 'Import pengguna' },
  { name: 'master.pengguna.export', description: 'Export pengguna' },

  // Perjalanan Dinas: Surat Tugas
  { name: 'perjalanan-dinas.surat-tugas.view-any', description: 'Melihat daftar surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.view', description: 'Melihat detail surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.create', description: 'Membuat surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.update', description: 'Mengubah surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.delete', description: 'Menghapus surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.print', description: 'Mencetak surat tugas' },

  // Perjalanan Dinas: Laporan (Assuming similar pattern, though not explicitly detailed in md for all actions)
  { name: 'perjalanan-dinas.laporan.view-any', description: 'Melihat daftar laporan' },
  { name: 'perjalanan-dinas.laporan.view', description: 'Melihat detail laporan' },
  { name: 'perjalanan-dinas.laporan.create', description: 'Membuat laporan' },
  { name: 'perjalanan-dinas.laporan.update', description: 'Mengubah laporan' },
  { name: 'perjalanan-dinas.laporan.delete', description: 'Menghapus laporan' },

  // Perjalanan Dinas: Kwitansi
  { name: 'perjalanan-dinas.kwitansi.view-any', description: 'Melihat daftar kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.view', description: 'Melihat detail kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.create', description: 'Membuat kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.update', description: 'Mengubah kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.delete', description: 'Menghapus kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.print', description: 'Mencetak kwitansi' },

  // Perjalanan Dinas: Pelaksana
  { name: 'perjalanan-dinas.pelaksana.view-any', description: 'Melihat daftar pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.view', description: 'Melihat detail pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.create', description: 'Menambah pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.update', description: 'Mengubah pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.delete', description: 'Menghapus pelaksana' },

  // Monitoring
  { name: 'monitoring.view-any', description: 'Melihat menu monitoring' },
  { name: 'monitoring.kalender.view-any', description: 'Melihat kalender monitoring' },
  { name: 'monitoring.matriks.view-any', description: 'Melihat matriks monitoring' },
  { name: 'monitoring.tindak-lanjut.view-any', description: 'Melihat tindak lanjut monitoring' },

  // Pengaturan: Profil
  { name: 'pengaturan.profil.view-any', description: 'Melihat profil' },
  { name: 'pengaturan.profil.update', description: 'Mengubah profil' },

  // Pengaturan: Roles
  { name: 'pengaturan.role.view-any', description: 'Melihat daftar roles' },
  { name: 'pengaturan.role.view', description: 'Melihat detail roles' },
  { name: 'pengaturan.role.create', description: 'Menambah roles' },
  { name: 'pengaturan.role.update', description: 'Mengubah roles' },
  { name: 'pengaturan.role.delete', description: 'Menghapus roles' },

  // Pengaturan: Permissions
  { name: 'pengaturan.permission.view-any', description: 'Melihat daftar permissions' },
  { name: 'pengaturan.permission.view', description: 'Melihat detail permissions' },
  { name: 'pengaturan.permission.create', description: 'Menambah permissions' },
  { name: 'pengaturan.permission.update', description: 'Mengubah permissions' },
  { name: 'pengaturan.permission.delete', description: 'Menghapus permissions' },

  // Pengaturan: Backup Restore
  { name: 'pengaturan.backup-restore.view-any', description: 'Melihat daftar backup' },
  { name: 'pengaturan.backup-restore.view', description: 'Melihat detail backup' },
  { name: 'pengaturan.backup-restore.create', description: 'Melakukan backup' },
  { name: 'pengaturan.backup-restore.update', description: 'Mengubah backup' }, // usually not used but kept for consistency
  { name: 'pengaturan.backup-restore.delete', description: 'Menghapus backup' },
  { name: 'pengaturan.backup-restore.restore', description: 'Melakukan restore' },

  // Dokumentasi
  { name: 'dokumentasi.panduan.view-any', description: 'Melihat panduan' },
  { name: 'dokumentasi.diskusi.view-any', description: 'Melihat diskusi' },

  // Dokumen: Surat Masuk
  { name: 'dokumen.surat-masuk.view-any', description: 'Melihat daftar surat masuk' },
  { name: 'dokumen.surat-masuk.view', description: 'Melihat detail surat masuk' },
  { name: 'dokumen.surat-masuk.create', description: 'Menambah surat masuk' },
  { name: 'dokumen.surat-masuk.update', description: 'Mengubah surat masuk' },
  { name: 'dokumen.surat-masuk.delete', description: 'Menghapus surat masuk' },
  { name: 'dokumen.surat-masuk.download', description: 'Download surat masuk' },
  { name: 'dokumen.surat-masuk.verify', description: 'Verifikasi surat masuk' },

  // Dokumen: Surat Keluar
  { name: 'dokumen.surat-keluar.view-any', description: 'Melihat daftar surat keluar' },
  { name: 'dokumen.surat-keluar.view', description: 'Melihat detail surat keluar' },
  { name: 'dokumen.surat-keluar.create', description: 'Menambah surat keluar' },
  { name: 'dokumen.surat-keluar.update', description: 'Mengubah surat keluar' },
  { name: 'dokumen.surat-keluar.delete', description: 'Menghapus surat keluar' },
  { name: 'dokumen.surat-keluar.download', description: 'Download surat keluar' },
  { name: 'dokumen.surat-keluar.verify', description: 'Verifikasi surat keluar' },

  // Dokumen: Sertifikat
  { name: 'dokumen.sertifikat.view-any', description: 'Melihat daftar sertifikat' },
  { name: 'dokumen.sertifikat.view', description: 'Melihat detail sertifikat' },
  { name: 'dokumen.sertifikat.create', description: 'Menambah sertifikat' },
  { name: 'dokumen.sertifikat.update', description: 'Mengubah sertifikat' },
  { name: 'dokumen.sertifikat.delete', description: 'Menghapus sertifikat' },
  { name: 'dokumen.sertifikat.download', description: 'Download sertifikat' },
  { name: 'dokumen.sertifikat.verify', description: 'Verifikasi sertifikat' },

  // Dokumen: Penghargaan
  { name: 'dokumen.penghargaan.view-any', description: 'Melihat daftar penghargaan' },
  { name: 'dokumen.penghargaan.view', description: 'Melihat detail penghargaan' },
  { name: 'dokumen.penghargaan.create', description: 'Menambah penghargaan' },
  { name: 'dokumen.penghargaan.update', description: 'Mengubah penghargaan' },
  { name: 'dokumen.penghargaan.delete', description: 'Menghapus penghargaan' },
  { name: 'dokumen.penghargaan.download', description: 'Download penghargaan' },
  { name: 'dokumen.penghargaan.verify', description: 'Verifikasi penghargaan' },

  // Dokumen: Laporan
  { name: 'dokumen.laporan.view-any', description: 'Melihat daftar laporan dokumen' },
  { name: 'dokumen.laporan.view', description: 'Melihat detail laporan dokumen' },
  { name: 'dokumen.laporan.create', description: 'Menambah laporan dokumen' },
  { name: 'dokumen.laporan.update', description: 'Mengubah laporan dokumen' },
  { name: 'dokumen.laporan.delete', description: 'Menghapus laporan dokumen' },
  { name: 'dokumen.laporan.download', description: 'Download laporan dokumen' },
  { name: 'dokumen.laporan.verify', description: 'Verifikasi laporan dokumen' },

  // Dokumen: Nota Dinas
  { name: 'dokumen.nota-dinas.view-any', description: 'Melihat daftar nota dinas' },
  { name: 'dokumen.nota-dinas.view', description: 'Melihat detail nota dinas' },
  { name: 'dokumen.nota-dinas.create', description: 'Menambah nota dinas' },
  { name: 'dokumen.nota-dinas.update', description: 'Mengubah nota dinas' },
  { name: 'dokumen.nota-dinas.delete', description: 'Menghapus nota dinas' },
  { name: 'dokumen.nota-dinas.download', description: 'Download nota dinas' },
  { name: 'dokumen.nota-dinas.verify', description: 'Verifikasi nota dinas' },

  // Dokumen: Memo
  { name: 'dokumen.memo.view-any', description: 'Melihat daftar memo' },
  { name: 'dokumen.memo.view', description: 'Melihat detail memo' },
  { name: 'dokumen.memo.create', description: 'Menambah memo' },
  { name: 'dokumen.memo.update', description: 'Mengubah memo' },
  { name: 'dokumen.memo.delete', description: 'Menghapus memo' },
  { name: 'dokumen.memo.download', description: 'Download memo' },
  { name: 'dokumen.memo.verify', description: 'Verifikasi memo' },

  // Dokumen: SOP
  { name: 'dokumen.sop.view-any', description: 'Melihat daftar SOP' },
  { name: 'dokumen.sop.view', description: 'Melihat detail SOP' },
  { name: 'dokumen.sop.create', description: 'Menambah SOP' },
  { name: 'dokumen.sop.update', description: 'Mengubah SOP' },
  { name: 'dokumen.sop.delete', description: 'Menghapus SOP' },
  { name: 'dokumen.sop.download', description: 'Download SOP' },
  { name: 'dokumen.sop.verify', description: 'Verifikasi SOP' },

  // Dokumen: Koperasi
  { name: 'dokumen.koperasi.view-any', description: 'Melihat daftar koperasi' },
  { name: 'dokumen.koperasi.view', description: 'Melihat detail koperasi' },
  { name: 'dokumen.koperasi.create', description: 'Menambah koperasi' },
  { name: 'dokumen.koperasi.update', description: 'Mengubah koperasi' },
  { name: 'dokumen.koperasi.delete', description: 'Menghapus koperasi' },
  { name: 'dokumen.koperasi.download', description: 'Download koperasi' },
  { name: 'dokumen.koperasi.verify', description: 'Verifikasi koperasi' },

  // Dokumen: DWP
  { name: 'dokumen.dwp.view-any', description: 'Melihat daftar DWP' },
  { name: 'dokumen.dwp.view', description: 'Melihat detail DWP' },
  { name: 'dokumen.dwp.create', description: 'Menambah DWP' },
  { name: 'dokumen.dwp.update', description: 'Mengubah DWP' },
  { name: 'dokumen.dwp.delete', description: 'Menghapus DWP' },
  { name: 'dokumen.dwp.download', description: 'Download DWP' },
  { name: 'dokumen.dwp.verify', description: 'Verifikasi DWP' },

  // Dokumen: FP BOS
  { name: 'dokumen.fp-bos.view-any', description: 'Melihat daftar FP BOS' },
  { name: 'dokumen.fp-bos.view', description: 'Melihat detail FP BOS' },
  { name: 'dokumen.fp-bos.create', description: 'Menambah FP BOS' },
  { name: 'dokumen.fp-bos.update', description: 'Mengubah FP BOS' },
  { name: 'dokumen.fp-bos.delete', description: 'Menghapus FP BOS' },
  { name: 'dokumen.fp-bos.download', description: 'Download FP BOS' },
  { name: 'dokumen.fp-bos.verify', description: 'Verifikasi FP BOS' },
];

const Permissions = () => {
  const queryClient = useQueryClient();
  const invalidateRoles = () => queryClient.invalidateQueries({ queryKey: rolesQueryKey });
  const { hasPermission } = useAuth();
  // State
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activeModule, setActiveModule] = useState('all');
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
    guard_name: 'web'
  });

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
      
      const result = await getPermissions(params);
      const responseData = result.data || {};
      const items = responseData.data || [];
      
      setData(items);
      setPagination(prev => ({ 
        ...prev, 
        page: responseData.current_page || 1,
        limit: responseData.per_page || 10,
        total: responseData.total || 0,
        lastPage: responseData.last_page || 1
      }));
    } catch (error) {
      console.error('Failed to fetch permissions:', error);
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
      'Generate Default Permissions?',
      'Ini akan menambahkan permission bawaan sistem yang belum ada.'
    );

    if (result.isConfirmed) {
      setLoading(true);
      try {
        const res = await getPermissions({ limit: 1000 });
        const existingNames = (res.data?.data || res.data || []).map(p => p.name);
        
        let count = 0;
        for (const p of DEFAULT_PERMISSIONS) {
          if (!existingNames.includes(p.name)) {
            await createPermission({ ...p, guard_name: 'web' });
            void invalidateRoles();
            count++;
          }
        }
        
        showAlert.success(`Berhasil menambahkan ${count} permission baru.`);
        fetchData();
      } catch (error) {
        console.error('Generate failed:', error);
        showAlert.error('Gagal generate permission');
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
      guard_name: 'web'
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Permission ${item.name} akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deletePermission(item.id);
        void invalidateRoles();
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
        await createPermission(formData);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updatePermission(formData.id, formData);
        showAlert.success('Data berhasil diperbarui');
      }
      
      setIsModalOpen(false);
      void invalidateRoles();
      fetchData();
    } catch (error) {
      console.error('Submit failed:', error);
      showAlert.error('Gagal menyimpan data: ' + (error.response?.data?.message || error.message));
    }
  };

  const getModulePrefix = (permName) => {
    const name = String(permName || '').trim().toLowerCase();
    if (!name.includes('.')) return 'lainnya';
    return name.split('.')[0] || 'lainnya';
  };

  const formatModuleLabel = (prefix) =>
    String(prefix || 'lainnya')
      .split(/[-_]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  const { summaryTabs, filteredData } = useMemo(() => {
    const counts = {};
    data.forEach((item) => {
      const prefix = getModulePrefix(item.name);
      counts[prefix] = (counts[prefix] || 0) + 1;
    });

    const sortedPrefixes = Object.entries(counts)
      .filter(([key]) => key !== 'lainnya')
      .sort((a, b) => b[1] - a[1]);

    const topEntries = sortedPrefixes.slice(0, 5);
    const topKeys = new Set(topEntries.map(([key]) => key));
    const lainnyaCount =
      (counts.lainnya || 0) +
      sortedPrefixes.slice(5).reduce((acc, [, count]) => acc + count, 0);

    const variants = ['blue', 'teal', 'indigo', 'violet', 'amber'];
    const tabs = [
      {
        key: 'all',
        label: 'Semua',
        count: data.length,
        icon: <Layers size={14} />,
        variant: 'emerald',
      },
      ...topEntries.map(([prefix, count], idx) => ({
        key: prefix,
        label: formatModuleLabel(prefix),
        count,
        icon: <FolderKey size={14} />,
        variant: variants[idx % variants.length],
      })),
    ];

    if (lainnyaCount > 0) {
      tabs.push({
        key: 'lainnya',
        label: 'Lainnya',
        count: lainnyaCount,
        icon: <FolderKey size={14} />,
        variant: 'slate',
      });
    }

    const filtered =
      activeModule === 'all'
        ? data
        : activeModule === 'lainnya'
        ? data.filter((item) => !topKeys.has(getModulePrefix(item.name)))
        : data.filter((item) => getModulePrefix(item.name) === activeModule);

    return { summaryTabs: tabs, filteredData: filtered };
  }, [data, activeModule]);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Key size={22} />}
          title="Management Permissions"
          subtitle="Kelola hak akses pengguna aplikasi."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Pengaturan', to: '#' },
            { label: 'Otorisasi', to: '#' },
            { label: 'Permissions', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={activeModule}
            onChange={(key) => {
              setActiveModule(key);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
          />

          {/* Toolbar */}
          <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="relative w-full md:w-64 h-10">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
              <Input
                type="text"
                placeholder="Cari permission..."
                value={search}
                onChange={handleSearch}
                className="pl-10 pr-4 h-10 dark:bg-gray-800 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap gap-2 w-full lg:w-auto justify-start lg:justify-end">
              {hasPermission('pengaturan.permission.create') && (
                <ActionDropdown
                  label="Aksi"
                  items={[
                    {
                      key: 'add',
                      label: 'Tambah Permission',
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
                      Nama Permission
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
                        <Key size={32} className="text-gray-300" />
                        <p>Tidak ada data permission ditemukan</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item, index) => (
                    <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.name}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.description || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                      <div className="flex justify-center gap-2">
                        {hasPermission('pengaturan.permission.update') && (
                          <Button
                            intent="edit"
                            onClick={() => handleEdit(item)}
                            title="Edit"
                          >
                            <Pencil size={20} />
                          </Button>
                        )}
                        {hasPermission('pengaturan.permission.delete') && (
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
          title={modalMode === 'add' ? 'Tambah Permission' : 'Edit Permission'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nama Permission <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="dark:bg-gray-700 dark:text-white"
                placeholder="Contoh: create-user"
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
                placeholder="Deskripsi singkat permission..."
                rows="3"
              />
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

export default Permissions;
