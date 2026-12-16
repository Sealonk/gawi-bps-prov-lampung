import { useState, useEffect } from 'react';
import api from '../../../../lib/axios';
import { useAuth } from '../../../../contexts/AuthContext';
import { showAlert } from '../../../../lib/sweetalert';
import { ROLES } from '../../../../constants/roles';

export const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', color: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' },
  { value: 'pending', label: 'Menunggu Persetujuan', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  { value: 'approved', label: 'Disetujui', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  { value: 'published', label: 'Dipublikasikan', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  { value: 'rejected', label: 'Ditolak', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  { value: 'archived', label: 'Diarsipkan', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
];

export const KATEGORI_OPTIONS = [
  'Pengumuman', 'Pemberitahuan', 'Informasi Umum', 'Event', 'Kebijakan', 'Lainnya',
];

/**
 * Custom Hook: useInformasi
 * 
 * Mengisolasi state, filtering, pagination, modal, dan approval workflow berita/pengumuman.
 */
export const useInformasi = () => {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, lastPage: 1, total: 0, limit: 15 });
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterKategori, setFilterKategori] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [detailItem, setDetailItem] = useState(null);
  const [modalMode, setModalMode] = useState('add');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const initialForm = {
    judul: '',
    kategori: '',
    isi_berita: '',
    cloud_tags: [],
    pembuat_berita: user?.name || user?.pegawai?.nama || '',
    is_tampil: false,
    status: 'draft',
    tampil_dari: '',
    tampil_sampai: '',
  };
  const [formData, setFormData] = useState(initialForm);

  // Role checks
  const roleNames = Array.isArray(user?.roles) ? user.roles.map(r => (typeof r === 'string' ? r : r.name)) : [];
  const isAdmin = roleNames.some(r => typeof r === 'string' && (r.includes(ROLES.INFORMASI_SUPERADMIN) || r.includes(ROLES.INFORMASI_ADMIN) || r.endsWith(ROLES.SUPERADMIN) || r.endsWith(`-${ROLES.ADMIN}`)));
  const isOperator = roleNames.includes(ROLES.INFORMASI_OPERATOR) && !isAdmin;

  const fetchData = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, per_page: pagination.limit };
      if (search) params.search = search;
      if (filterStatus) params.status = filterStatus;
      if (filterKategori) params.kategori = filterKategori;

      const response = await api.get('/master/informasi', { params });
      const result = response.data;
      setData(result.data.data || []);
      setPagination({
        page: result.data.current_page || 1,
        lastPage: result.data.last_page || 1,
        total: result.data.total || 0,
        limit: result.data.per_page || 15,
      });
    } catch (error) {
      console.error('Failed to fetch informasi', error);
      if (error.response?.status === 403) {
        showAlert.error('Anda tidak memiliki akses ke fitur Informasi');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterStatus, filterKategori]);

  const handleAdd = () => {
    setModalMode('add');
    setEditingId(null);
    setFormData({
      ...initialForm,
      pembuat_berita: user?.name || user?.pegawai?.nama || '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setEditingId(item.id);
    setFormData({
      judul: item.judul || '',
      kategori: item.kategori || '',
      isi_berita: item.isi_berita || '',
      cloud_tags: Array.isArray(item.cloud_tags) ? item.cloud_tags : [],
      pembuat_berita: item.pembuat_berita || '',
      is_tampil: !!item.is_tampil,
      status: item.status || 'draft',
      tampil_dari: item.tampil_dari ? item.tampil_dari.slice(0, 16) : '',
      tampil_sampai: item.tampil_sampai ? item.tampil_sampai.slice(0, 16) : '',
    });
    setIsModalOpen(true);
  };

  const handleDetail = (item) => {
    setDetailItem(item);
    setIsDetailModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm('Hapus Informasi', `Apakah Anda yakin ingin menghapus informasi "${item.judul}"?`, 'Ya, Hapus');
    if (!result.isConfirmed) return;

    try {
      await api.delete(`/master/informasi/${item.id}`);
      showAlert.success('Informasi berhasil dihapus');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menghapus informasi');
    }
  };

  const handleSubmit = async () => {
    if (!formData.judul || !formData.isi_berita) {
      showAlert.error('Judul dan Isi Berita wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        tampil_dari: formData.tampil_dari || null,
        tampil_sampai: formData.tampil_sampai || null,
      };

      if (modalMode === 'add') {
        await api.post('/master/informasi', payload);
        showAlert.success('Informasi berhasil ditambahkan');
      } else {
        await api.put(`/master/informasi/${editingId}`, payload);
        showAlert.success('Informasi berhasil diperbarui');
      }

      setIsModalOpen(false);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menyimpan informasi');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitForApproval = async (item) => {
    const result = await showAlert.confirm('Ajukan Persetujuan', `Ajukan informasi "${item.judul}" untuk persetujuan admin?`, 'Ya, Ajukan');
    if (!result.isConfirmed) return;

    try {
      await api.post(`/master/informasi/${item.id}/submit`);
      showAlert.success('Informasi berhasil diajukan untuk persetujuan');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal mengajukan informasi');
    }
  };

  const handleApprove = async (item, publishDirectly = false) => {
    const action = publishDirectly ? 'setujui dan publikasikan' : 'setujui';
    const result = await showAlert.confirm(
      publishDirectly ? 'Setujui & Publikasikan' : 'Setujui Informasi',
      `Apakah Anda yakin ingin ${action} informasi "${item.judul}"?`,
      publishDirectly ? 'Ya, Setujui & Publikasikan' : 'Ya, Setujui'
    );
    if (!result.isConfirmed) return;

    try {
      await api.post(`/master/informasi/${item.id}/approve`, { publish: publishDirectly });
      showAlert.success(`Informasi berhasil di${action}`);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menyetujui informasi');
    }
  };

  const handleOpenReject = (item) => {
    setRejectingId(item.id);
    setRejectReason('');
    setIsRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      showAlert.error('Alasan penolakan wajib diisi');
      return;
    }

    try {
      await api.post(`/master/informasi/${rejectingId}/reject`, { rejected_reason: rejectReason });
      showAlert.success('Informasi berhasil ditolak');
      setIsRejectModalOpen(false);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menolak informasi');
    }
  };

  const handleToggleTampil = async (item) => {
    try {
      await api.post(`/master/informasi/${item.id}/toggle-tampil`);
      showAlert.success(`Status tampilan berhasil diubah`);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal mengubah status tampilan');
    }
  };

  return {
    user,
    isAdmin,
    isOperator,
    data,
    loading,
    pagination,
    search,
    setSearch,
    filterStatus,
    setFilterStatus,
    filterKategori,
    setFilterKategori,
    isModalOpen,
    setIsModalOpen,
    isDetailModalOpen,
    setIsDetailModalOpen,
    isRejectModalOpen,
    setIsRejectModalOpen,
    rejectReason,
    setRejectReason,
    detailItem,
    modalMode,
    formData,
    setFormData,
    submitting,
    fetchData,
    handleAdd,
    handleEdit,
    handleDetail,
    handleDelete,
    handleSubmit,
    handleSubmitForApproval,
    handleApprove,
    handleOpenReject,
    handleReject,
    handleToggleTampil,
  };
};
