import { useState, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import useDataTable from '../../../../hooks/useDataTable';
import {
  getMitraList,
  createMitra,
  updateMitra,
  deleteMitra,
  exportMitra,
  importMitra
} from '../../../../services/mitraService';
import { MASTER_LOOKUP_KEYS, useSatkerLookup } from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole, canManageResource } from '../../../../utils/roleHelper';
import { ADMIN_ROLES, SUPERADMIN_ROLES } from '../../../../constants/roles';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Custom Hook untuk mengelola data & state Master Mitra.
 */
export const useMitra = () => {
  const { user, hasPermission } = useAuth();
  const userRoles = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean)
    : [];
  const isAdminRole = checkRole(user, ADMIN_ROLES);
  const isReadOnlyRole =
    !isAdminRole &&
    userRoles.some((r) => {
      const role = String(r);
      return (
        /(^|-)operator(-|$)/.test(role) ||
        role.endsWith('-kepala') ||
        role.endsWith('-supervisor') ||
        role.endsWith('-ppk')
      );
    });

  const [filterSatkerId, setFilterSatkerId] = useState('');

  const filterParams = useMemo(() => {
    const params = {};
    if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
    return params;
  }, [filterSatkerId]);

  const {
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    fetchData
  } = useDataTable({
    fetchService: getMitraList,
    filterParams
  });

  const queryClient = useQueryClient();
  const { data: satuanKerjaList } = useSatkerLookup();

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerId(user.satuan_kerja_kode || '');
    }
  }, [user]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState({
    satuan_kerja_kode: null,
    nama: '',
    nik_nip: '',
    jabatan: '',
    status: 1
  });

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    nama_satuan_kerja: true,
    nama: true,
    nik_nip: true,
    jabatan: true,
    status: true
  });

  const canManage = canManageResource(user, 'master.mitra');
  const canCreate = !isReadOnlyRole && (hasPermission('master.mitra.create') || canManage);
  const canUpdate = !isReadOnlyRole && (hasPermission('master.mitra.update') || canManage);
  const canDelete = !isReadOnlyRole && (hasPermission('master.mitra.delete') || canManage);
  const canImport = !isReadOnlyRole && (hasPermission('master.mitra.import') || canManage);
  const canExport = hasPermission('master.mitra.export') || canManage || isReadOnlyRole;

  const handleOpenAdd = () => {
    setModalMode('add');
    setFormData({
      satuan_kerja_kode: user?.satuan_kerja_kode || (satuanKerjaList.length > 0 ? satuanKerjaList[0].kode : null),
      nama: '',
      nik_nip: '',
      jabatan: '',
      status: 1
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode('edit');
    setFormData({
      ...item,
      satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode
    });
    setIsModalOpen(true);
  };

  const handleOpenView = (item) => {
    setModalMode('view');
    setFormData({
      ...item,
      satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Mitra?',
      `Anda yakin ingin menghapus mitra "${item.nama}"? Data yang dihapus tidak dapat dikembalikan.`
    );
    if (!result.isConfirmed) return;

    try {
      await deleteMitra(item.slug || item.id);
      queryClient.invalidateQueries({ queryKey: MASTER_LOOKUP_KEYS.mitra });
      showAlert.success('Berhasil', 'Mitra berhasil dihapus');
      fetchData();
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menghapus data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createMitra(formData);
        showAlert.success('Berhasil', 'Mitra berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateMitra(formData.slug || formData.id, formData);
        showAlert.success('Berhasil', 'Mitra berhasil diperbarui');
      }
      queryClient.invalidateQueries({ queryKey: MASTER_LOOKUP_KEYS.mitra });
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menyimpan data');
    }
  };

  const handleImportSubmit = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const response = await importMitra(formDataUpload);
      showAlert.success('Berhasil', response.data?.message || 'Data berhasil diimport');
      fetchData();
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal mengimport data');
    } finally {
      e.target.value = null;
    }
  };

  const handleExportSubmit = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter((key) => exportColumns[key]);
      if (selectedColumns.length === 0) {
        showAlert.warning('Peringatan', 'Pilih minimal satu kolom untuk diexport');
        return;
      }
      await exportMitra({
        ...filterParams,
        columns: selectedColumns
      });
      setIsExportModalOpen(false);
    } catch (error) {
      showAlert.error('Gagal', 'Gagal mengexport data');
    }
  };

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    worksheet.columns = [
      { header: 'Satuan Kerja Kode', key: 'satuan_kerja_kode', width: 20 },
      { header: 'Nama', key: 'nama', width: 30 },
      { header: 'NIK/NIP', key: 'nik_nip', width: 25 },
      { header: 'Jabatan', key: 'jabatan', width: 30 },
      { header: 'Status (1/0)', key: 'status', width: 15 }
    ];

    worksheet.addRow({
      satuan_kerja_kode: '6300',
      nama: 'John Doe',
      nik_nip: '6371012345678901',
      jabatan: 'Petugas Lapangan',
      status: 1
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template_master_mitra.xlsx';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return {
    user,
    filterSatkerId,
    setFilterSatkerId,
    satuanKerjaList,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    canCreate,
    canUpdate,
    canDelete,
    canImport,
    canExport,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    isExportModalOpen,
    setIsExportModalOpen,
    exportColumns,
    setExportColumns,
    handleOpenAdd,
    handleOpenEdit,
    handleOpenView,
    handleDelete,
    handleSubmit,
    handleImportSubmit,
    handleExportSubmit,
    handleDownloadTemplate
  };
};
