import { useState, useEffect, useMemo } from 'react';
import useDataTable from '../../../../hooks/useDataTable';
import {
  getRapatRooms,
  createRapatRoom,
  updateRapatRoom,
  deleteRapatRoom,
  importRapatRooms
} from '../../../../services/rapatService';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../../../constants/roles';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Custom Hook untuk mengelola data & state Master Rapat Ruangan.
 */
export const useRapatRuangan = () => {
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const filterParams = useMemo(() => ({
    satuan_kerja_kode: filterSatkerId,
    status: filterStatus
  }), [filterSatkerId, filterStatus]);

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
    fetchService: getRapatRooms,
    filterParams
  });

  const { data: satuanKerjaList } = useSatkerLookup();

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode || '';
      setFilterSatkerId(userSatkerId);
    }
  }, [user]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState({
    satuan_kerja_kode: '',
    nama_room: '',
    lokasi: '',
    deskripsi: '',
    kapasitas: '',
    status: true
  });

  const handleOpenAdd = () => {
    setModalMode('add');
    setFormData({
      satuan_kerja_kode: filterSatkerId || user?.satuan_kerja_kode || '',
      nama_room: '',
      lokasi: '',
      deskripsi: '',
      kapasitas: '',
      status: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode('edit');
    setFormData({
      id: item.id,
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      nama_room: item.nama_room || '',
      lokasi: item.lokasi || '',
      deskripsi: item.deskripsi || '',
      kapasitas: item.kapasitas || '',
      status: item.status !== undefined ? Boolean(item.status) : true
    });
    setIsModalOpen(true);
  };

  const handleOpenView = (item) => {
    setModalMode('view');
    setFormData({
      id: item.id,
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      nama_room: item.nama_room || '',
      lokasi: item.lokasi || '',
      deskripsi: item.deskripsi || '',
      kapasitas: item.kapasitas || '',
      status: item.status !== undefined ? Boolean(item.status) : true
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Ruangan?',
      `Apakah Anda yakin ingin menghapus ruangan "${item.nama_room}"?`
    );
    if (!result.isConfirmed) return;

    try {
      await deleteRapatRoom(item.id);
      showAlert.success('Berhasil', 'Ruangan berhasil dihapus');
      fetchData();
    } catch (error) {
      console.error('Delete room failed:', error);
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menghapus ruangan');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createRapatRoom(formData);
        showAlert.success('Berhasil', 'Ruangan berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateRapatRoom(formData.id, formData);
        showAlert.success('Berhasil', 'Ruangan berhasil diperbarui');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Save room failed:', error);
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menyimpan ruangan');
    }
  };

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    worksheet.columns = [
      { header: 'Kode Satker', key: 'satuan_kerja_kode', width: 15 },
      { header: 'Nama Ruangan', key: 'nama_room', width: 25 },
      { header: 'Lokasi', key: 'lokasi', width: 20 },
      { header: 'Kapasitas', key: 'kapasitas', width: 12 },
      { header: 'Deskripsi', key: 'deskripsi', width: 30 },
      { header: 'Status (1/0)', key: 'status', width: 12 }
    ];

    worksheet.addRow({
      satuan_kerja_kode: '6300',
      nama_room: 'Ruang Rapat Utama',
      lokasi: 'Lantai 2',
      kapasitas: 50,
      deskripsi: 'Dilengkapi proyektor dan AC',
      status: 1
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_ruang_rapat.xlsx';
    a.click();
    window.URL.revokeObjectURL(url);
    showAlert.success('Template berhasil diunduh');
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadFormData = new FormData();
    uploadFormData.append('file', file);

    try {
      await importRapatRooms(uploadFormData);
      showAlert.success('Import Berhasil', 'Data ruangan rapat berhasil diimport.');
      fetchData();
    } catch (error) {
      console.error('Import room failed:', error);
      showAlert.error('Import Gagal', error.response?.data?.message || 'Terjadi kesalahan saat import.');
    } finally {
      e.target.value = '';
    }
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
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    handleOpenAdd,
    handleOpenEdit,
    handleOpenView,
    handleDelete,
    handleSubmit,
    handleDownloadTemplate,
    handleUploadTemplate
  };
};
