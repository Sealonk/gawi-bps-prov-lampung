import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../../../lib/axios';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../../../constants/roles';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Custom Hook untuk mengelola data & aksi Konfigurasi Sistem.
 */
export const useConfigs = () => {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, lastPage: 1, total: 0, limit: 15 });
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();
  const [selectedSatker, setSelectedSatker] = useState('');
  const { data: satkerOptions, isLoading: satkerLoading } = useSatkerLookup({ sortByKode: true });
  const [availableKeys, setAvailableKeys] = useState({});
  const [showAvailableKeys, setShowAvailableKeys] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    satuan_kerja_kode: '',
    key: '',
    value: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const isSuperAdmin = checkRole(user, SUPERADMIN_ROLES);
  const canManage = isSuperAdmin || hasPermission('master.config.manage');

  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, per_page: pagination.limit };
      if (search) params.search = search;
      if (selectedSatker) params.satuan_kerja_kode = selectedSatker;

      const response = await api.get('/master/configs', { params });
      const result = response.data;
      setData(result.data.data || []);
      setPagination({
        page: result.data.current_page || 1,
        lastPage: result.data.last_page || 1,
        total: result.data.total || 0,
        limit: result.data.per_page || 15,
      });
      setAvailableKeys(result.available_keys || {});
    } catch (error) {
      console.error('Failed to fetch configs', error);
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, search, selectedSatker]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenAdd = (prefillKey = '') => {
    setModalMode('add');
    setEditingId(null);
    setFormData({
      satuan_kerja_kode: '',
      key: prefillKey,
      value: '',
      description: availableKeys[prefillKey]?.description || '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode('edit');
    setEditingId(item.id);
    let valStr = item.value;
    if (typeof item.value === 'object' && item.value !== null) {
      valStr = JSON.stringify(item.value, null, 2);
    }
    setFormData({
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      key: item.key,
      value: valStr,
      description: item.description || '',
    });
    setIsModalOpen(true);
  };

  const handleOpenView = (item) => {
    setModalMode('view');
    setEditingId(item.id);
    let valStr = item.value;
    if (typeof item.value === 'object' && item.value !== null) {
      valStr = JSON.stringify(item.value, null, 2);
    }
    setFormData({
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      key: item.key,
      value: valStr,
      description: item.description || '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id, keyName) => {
    const result = await showAlert.confirm(
      'Hapus Konfigurasi?',
      `Konfigurasi "${keyName}" akan dihapus permanen.`
    );
    if (!result.isConfirmed) return;

    try {
      await api.delete(`/master/configs/${id}`);
      showAlert.success('Berhasil', 'Konfigurasi berhasil dihapus');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menghapus konfigurasi');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let parsedValue = formData.value;
      try {
        parsedValue = JSON.parse(formData.value);
      } catch {
        // Biarkan teks biasa jika bukan JSON valid
      }

      const payload = {
        satuan_kerja_kode: formData.satuan_kerja_kode || null,
        key: formData.key,
        value: parsedValue,
        description: formData.description || null,
      };

      if (modalMode === 'add') {
        await api.post('/master/configs', payload);
        showAlert.success('Berhasil', 'Konfigurasi berhasil ditambahkan');
      } else {
        await api.put(`/master/configs/${editingId}`, payload);
        showAlert.success('Berhasil', 'Konfigurasi berhasil diperbarui');
      }

      queryClient.invalidateQueries({ queryKey: ['filter-tahun-options'] });
      setIsModalOpen(false);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error('Gagal', error.response?.data?.message || 'Gagal menyimpan konfigurasi');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    data,
    loading,
    pagination,
    search,
    setSearch,
    selectedSatker,
    setSelectedSatker,
    satkerOptions,
    satkerLoading,
    availableKeys,
    showAvailableKeys,
    setShowAvailableKeys,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    submitting,
    canManage,
    fetchData,
    handleOpenAdd,
    handleOpenEdit,
    handleOpenView,
    handleDelete,
    handleSubmit
  };
};
