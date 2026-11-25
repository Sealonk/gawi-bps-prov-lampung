import { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import { useAuth } from '../../../contexts/AuthContext';
// Sesuaikan import service dengan modul yang sedang dikembangkan
// import * as entityService from '../../../services/entityService';

/**
 * Custom Hook: useStandardPage
 * 
 * Bertanggung jawab atas SEMUA logika state, filter, pagination, modal,
 * serta komunikasi API (CRUD).
 * 
 * Standar baris kode file ini: 100 - 200 baris.
 */
export const useStandardPage = () => {
  const { user } = useAuth();

  // State Data & Loading
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Pagination
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    perPage: 10,
  });

  // State Filter & Pencarian
  const [search, setSearch] = useState('');
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);

  // State Modal (Form & Detail)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  /**
   * Mengambil data dari API backend berdasarkan parameter filter aktif.
   * [PENTING] Selalu sertakan penanganan error dengan notifikasi yang informatif.
   */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.currentPage,
        per_page: pagination.perPage,
        search: search.trim() || undefined,
        satker_id: filterSatkerId || undefined,
      };

      // Contoh pemanggilan service:
      // const res = await entityService.getList(params);
      // setItems(res.data.data || []);
      // setPagination((prev) => ({
      //   ...prev,
      //   currentPage: res.data.current_page || 1,
      //   totalPages: res.data.last_page || 1,
      //   totalItems: res.data.total || 0,
      // }));
    } catch (error) {
      console.error('Gagal mengambil data:', error);
      Swal.fire({
        icon: 'error',
        title: 'Kesalahan Sistem',
        text: error?.response?.data?.message || 'Gagal memuat data dari server.',
      });
    } finally {
      setLoading(false);
    }
  }, [pagination.currentPage, pagination.perPage, search, filterSatkerId]);

  // Trigger fetch data setiap kali dependency berubah
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handler Halaman / Pagination
  const setPage = (pageNumber) => {
    setPagination((prev) => ({ ...prev, currentPage: pageNumber }));
  };

  // Navigasi Modal Form
  const openCreateModal = () => {
    setSelectedItem(null); // Data null menandakan mode "Tambah Baru"
    setIsFormOpen(true);
  };

  const openEditModal = (item) => {
    setSelectedItem(item); // Isi dengan data terpilih untuk mode "Edit"
    setIsFormOpen(true);
  };

  const openDetailModal = (item) => {
    setSelectedItem(item);
    setIsDetailOpen(true);
  };

  const closeModals = () => {
    setIsFormOpen(false);
    setIsDetailOpen(false);
    setSelectedItem(null);
  };

  /**
   * Menyimpan data (Create / Update)
   * [PENTING] Validasi input & enkripsi payload dilakukan di service sebelum kirim ke backend
   */
  const handleSave = async (formData) => {
    try {
      setIsSubmitting(true);
      if (selectedItem?.id) {
        // Mode Update
        // await entityService.update(selectedItem.id, formData);
        Swal.fire('Berhasil', 'Data berhasil diperbarui.', 'success');
      } else {
        // Mode Create
        // await entityService.create(formData);
        Swal.fire('Berhasil', 'Data baru berhasil ditambahkan.', 'success');
      }
      closeModals();
      fetchData(); // Refresh daftar data
    } catch (error) {
      console.error('Gagal menyimpan data:', error);
      Swal.fire('Gagal Menyimpan', error?.response?.data?.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Menghapus data dengan konfirmasi SweetAlert standar
   * [PENTING] Selalu berikan konfirmasi ganda sebelum operasi destruktif
   */
  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: 'Apakah Anda yakin?',
      text: `Data "${item.nama || item.id}" akan dihapus permanen!`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
    });

    if (result.isConfirmed) {
      try {
        setLoading(true);
        // await entityService.remove(item.id);
        Swal.fire('Dihapus!', 'Data telah berhasil dihapus.', 'success');
        fetchData();
      } catch (error) {
        console.error('Gagal menghapus data:', error);
        Swal.fire('Gagal', error?.response?.data?.message || 'Data gagal dihapus.', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  return {
    items,
    loading,
    isSubmitting,
    pagination,
    setPage,
    search,
    setSearch,
    filterSatkerId,
    setFilterSatkerId,
    satuanKerjaList,
    user,
    isFormOpen,
    isDetailOpen,
    selectedItem,
    openCreateModal,
    openEditModal,
    openDetailModal,
    closeModals,
    handleSave,
    handleDelete,
  };
};
