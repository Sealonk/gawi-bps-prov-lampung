import { useState, useEffect, useMemo } from 'react';
import useDataTable from '../../../../hooks/useDataTable';
import {
  getAkunZoomList,
  createAkunZoom,
  updateAkunZoom,
  deleteAkunZoom,
  exportAkunZoom,
  importAkunZoom
} from '../../../../services/akunZoomService';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { canManageResource, checkRole } from '../../../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../../../constants/roles';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Custom Hook untuk mengelola state dan data Master Akun Zoom.
 */
export const useAkunZoom = () => {
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const filterParams = useMemo(() => {
    const params = {};
    if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
    if (filterStatus !== '') params.status = filterStatus;
    return params;
  }, [filterSatkerId, filterStatus]);

  const {
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse
  } = useDataTable({
    fetchService: getAkunZoomList,
    filterParams
  });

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
    nama_akun: '',
    email_akun: '',
    deskripsi: '',
    kapasitas: '',
    jumlah_lisensi: '',
    status: 1
  });

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    nama_satuan_kerja: true,
    nama_akun: true,
    email_akun: true,
    deskripsi: true,
    kapasitas: true,
    jumlah_lisensi: true,
    status: true
  });

  const canManage = canManageResource(user, 'master.zoom-account');
  const canCreate = hasPermission('master.zoom-account.create') || canManage;
  const canUpdate = hasPermission('master.zoom-account.update') || canManage;
  const canDelete = hasPermission('master.zoom-account.delete') || canManage;
  const canImport = hasPermission('master.zoom-account.import') || canManage;
  const canExport = hasPermission('master.zoom-account.export') || canManage;

  const handleOpenAdd = () => {
    setModalMode('add');
    setFormData({
      satuan_kerja_kode: user?.satuan_kerja_kode || (satuanKerjaList.length > 0 ? satuanKerjaList[0].kode : null),
      nama_akun: '',
      email_akun: '',
      deskripsi: '',
      kapasitas: '',
      jumlah_lisensi: '',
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
      'Hapus Akun Zoom?',
      `Anda yakin ingin menghapus akun "${item.nama_akun}"? Data yang dihapus tidak dapat dikembalikan.`
    );
    if (!result.isConfirmed) return;

    try {
      await deleteAkunZoom(item.slug || item.id);
      showAlert.success('Berhasil', 'Akun Zoom berhasil dihapus');
      fetchData();
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menghapus data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createAkunZoom(formData);
        showAlert.success('Berhasil', 'Akun Zoom berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateAkunZoom(formData.slug || formData.id, formData);
        showAlert.success('Berhasil', 'Akun Zoom berhasil diperbarui');
      }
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

    setIsImporting(true);
    try {
      const response = await importAkunZoom(formDataUpload);
      showAlert.success('Berhasil', response.data?.message || 'Data berhasil diimport');
      fetchData();
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal mengimport data');
    } finally {
      setIsImporting(false);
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
      await exportAkunZoom({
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
      { header: 'Nama Akun', key: 'nama_akun', width: 30 },
      { header: 'Email Akun', key: 'email_akun', width: 30 },
      { header: 'Deskripsi', key: 'deskripsi', width: 40 },
      { header: 'Kapasitas', key: 'kapasitas', width: 15 },
      { header: 'Jumlah Lisensi', key: 'jumlah_lisensi', width: 15 },
      { header: 'Status (1/0)', key: 'status', width: 15 }
    ];

    worksheet.addRow({
      satuan_kerja_kode: '6300',
      nama_akun: 'Zoom BPS Prov',
      email_akun: 'bps6300@bps.go.id',
      deskripsi: 'Akun Utama',
      kapasitas: 300,
      jumlah_lisensi: 1,
      status: 1
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template_master_zoom_account.xlsx';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterStatus,
    setFilterStatus,
    satuanKerjaList,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    rawResponse,
    canCreate,
    canUpdate,
    canDelete,
    canImport,
    canExport,
    isImporting,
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
