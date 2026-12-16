import { useState, useEffect, useMemo } from 'react';
import useDataTable from '../../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { usePegawaiLookup, useSatkerLookup } from '../../../../hooks/useMasterLookups';
import {
  getJabatanPerjadinList,
  createJabatanPerjadin,
  updateJabatanPerjadin,
  deleteJabatanPerjadin,
  exportJabatanPerjadin,
  importJabatanPerjadin
} from '../../../../services/perjadinMasterService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ADMIN_ROLES, MASTER_PERJADIN_TAMBAH_ONLY_ROLES } from '../../../../constants/roles';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Custom Hook untuk mengelola data & aksi Jabatan Perjadin.
 */
export const useJabatanPerjadin = () => {
  const { user, hasPermission } = useAuth();

  const canAdminMaster = checkRole(user, ADMIN_ROLES);
  const canTambahOnlyRole = checkRole(user, MASTER_PERJADIN_TAMBAH_ONLY_ROLES);
  const canCreate = hasPermission('master.perjadin-jabatan.create') || canAdminMaster || canTambahOnlyRole;
  const canUpdate = hasPermission('master.perjadin-jabatan.update') || canAdminMaster || canTambahOnlyRole;
  const canDelete = hasPermission('master.perjadin-jabatan.delete') || canAdminMaster || canTambahOnlyRole;
  const canImport = hasPermission('master.perjadin-jabatan.import') || canAdminMaster;
  const canExport = hasPermission('master.perjadin-jabatan.export') || canAdminMaster;
  const canView = hasPermission('master.perjadin-jabatan.view') || canAdminMaster || canTambahOnlyRole;

  const [filterStatus, setFilterStatus] = useState('');

  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse
  } = useDataTable({
    fetchService: getJabatanPerjadinList,
    filterParams: useMemo(() => {
      const params = {};
      if (filterStatus !== '') params.status = filterStatus;
      return params;
    }, [filterStatus])
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState({
    satuan_kerja_kode: '',
    tahun: new Date().getFullYear().toString(),
    nip_kpa: '',
    nip_ppk_ppis: '',
    nip_ppk_dukman: '',
    nip_bendahara_pengeluaran: ''
  });

  const { data: rawPegawai, isLoading: loadingPegawai } = usePegawaiLookup({ enabled: isModalOpen });
  const { data: rawSatker, isLoading: loadingSatker } = useSatkerLookup({ enabled: isModalOpen });
  const loadingOptions = loadingPegawai || loadingSatker;

  const pegawaiOptions = useMemo(
    () =>
      rawPegawai.map((p) => ({
        label: `[${p.nip_baru}] ${p.nama_gelar || p.nama}`,
        value: p.nip_baru
      })),
    [rawPegawai]
  );

  const satkerOptions = useMemo(
    () =>
      rawSatker.map((s) => ({
        label: s.nama,
        value: s.kode
      })),
    [rawSatker]
  );

  const { yearOptions } = useFilterTahunOptions();

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFormData((prev) => {
      const p = String(prev?.tahun || '').trim();
      if (!p || yearOptions.includes(p)) return prev;
      return { ...prev, tahun: yearOptions[yearOptions.length - 1] };
    });
  }, [yearOptions]);

  const handleAdd = () => {
    setModalMode('add');
    setFormData({
      satuan_kerja_kode: user?.satuan_kerja_kode || '',
      tahun: new Date().getFullYear().toString(),
      nip_kpa: '',
      nip_ppk_ppis: '',
      nip_ppk_dukman: '',
      nip_bendahara_pengeluaran: ''
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setFormData({
      id: item.id,
      satuan_kerja_kode: item.satuan_kerja_kode,
      tahun: item.tahun?.toString() || new Date().getFullYear().toString(),
      nip_kpa: item.nip_kpa || '',
      nip_ppk_ppis: item.nip_ppk_ppis || '',
      nip_ppk_dukman: item.nip_ppk_dukman || '',
      nip_bendahara_pengeluaran: item.nip_bendahara_pengeluaran || ''
    });
    setIsModalOpen(true);
  };

  const handleView = (item) => {
    setModalMode('view');
    setFormData({
      id: item.id,
      satuan_kerja_kode: item.satuan_kerja_kode,
      tahun: item.tahun?.toString() || new Date().getFullYear().toString(),
      nip_kpa: item.nip_kpa || '',
      nip_ppk_ppis: item.nip_ppk_ppis || '',
      nip_ppk_dukman: item.nip_ppk_dukman || '',
      nip_bendahara_pengeluaran: item.nip_bendahara_pengeluaran || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data jabatan perjadin untuk tahun ${item.tahun} akan dihapus.`
    );
    if (!result.isConfirmed) return;
    try {
      await deleteJabatanPerjadin(item.id);
      showAlert.success('Data berhasil dihapus');
      fetchData();
    } catch (error) {
      console.error('Delete failed:', error);
      showAlert.error('Gagal menghapus data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createJabatanPerjadin(formData);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateJabatanPerjadin(formData.id, formData);
        showAlert.success('Data berhasil diperbarui');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Submit failed:', error);
      showAlert.error('Gagal menyimpan data');
    }
  };

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    worksheet.columns = [
      { header: 'Kode Satuan Kerja', key: 'satuan_kerja_kode', width: 20 },
      { header: 'Tahun', key: 'tahun', width: 10 },
      { header: 'NIP KPA', key: 'nip_kpa', width: 22 },
      { header: 'NIP PPK PPIS', key: 'nip_ppk_ppis', width: 22 },
      { header: 'NIP PPK Dukman', key: 'nip_ppk_dukman', width: 22 },
      { header: 'NIP Bendahara Pengeluaran', key: 'nip_bendahara_pengeluaran', width: 25 }
    ];

    worksheet.addRow({
      satuan_kerja_kode: '6300',
      tahun: '2026',
      nip_kpa: '198001012005011001',
      nip_ppk_ppis: '198202022006022002',
      nip_ppk_dukman: '198403032007031003',
      nip_bendahara_pengeluaran: '198604042008042004'
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template_jabatan_perjadin.xlsx';
    link.click();
    window.URL.revokeObjectURL(url);
    showAlert.success('Template berhasil diunduh');
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await importJabatanPerjadin(file);
      showAlert.success('Import berhasil');
      fetchData();
    } catch (error) {
      console.error('Import failed:', error);
      showAlert.error('Gagal import data');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportData = async () => {
    try {
      const response = await exportJabatanPerjadin();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `data_jabatan_perjadin_${new Date().getTime()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showAlert.success('Export berhasil');
    } catch (error) {
      console.error('Export failed:', error);
      showAlert.error('Gagal export data');
    }
  };

  return {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    filterStatus,
    setFilterStatus,
    rawResponse,
    canCreate,
    canUpdate,
    canDelete,
    canImport,
    canExport,
    canView,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    yearOptions,
    pegawaiOptions,
    satkerOptions,
    loadingOptions,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
    handleDownloadTemplate,
    handleUploadTemplate,
    handleExportData
  };
};
