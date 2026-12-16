import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getGuides, createGuide, updateGuide, incrementViewCount, downloadGuide } from '../../../services/guideService';
import { showAlert } from '../../../lib/sweetalert';

export const CATEGORIES = ['semua', 'perjadin', 'rapat', 'dokumen', 'umum'];

export const getCategoryColor = (category) => {
  const colors = {
    perjadin: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    rapat: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    zoom: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    dokumen: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    umum: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
    lainnya: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  };
  return colors[category] || colors.lainnya;
};

/**
 * Custom Hook usePanduan
 * Mengelola pemanggilan panduan dengan TanStack Query caching dan operasi modal
 */
export const usePanduan = (currentUser) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [selectedGuide, setSelectedGuide] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState({
    judul: '',
    kategori: 'umum',
    konten: '',
    is_active: true,
    file: null
  });

  // TanStack Query untuk caching panduan
  const {
    data: guides = [],
    isLoading: loading,
    refetch: fetchGuides
  } = useQuery({
    queryKey: ['panduan', search],
    queryFn: async () => {
      const res = await getGuides({ search });
      const data = res.data?.data || res.data || res || [];
      return Array.isArray(data) ? data : [];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000
  });

  const handleDownload = async (guide) => {
    try {
      if (!guide.file_path && !guide.nama_file) {
        const blob = new Blob([
          `=====================================================\n` +
          `PANDUAN APLIKASI GAWI: ${(guide.judul || '').toUpperCase()}\n` +
          `Kategori: ${guide.kategori || '-'}\n` +
          `=====================================================\n\n` +
          `${guide.konten || ''}\n\n` +
          (guide.detail ? `DETAIL PANDUAN:\n${guide.detail}\n\n` : '') +
          `GAWI - Gerakan Administrasi Wujudkan Integrasi\n` +
          `BPS Provinsi Lampung\n`
        ], { type: 'text/plain;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${(guide.judul || 'panduan').replace(/[^a-zA-Z0-9]/g, '_')}.txt`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        showAlert.success('Panduan berhasil diunduh');
        return;
      }

      const response = await downloadGuide(guide.id || guide.slug);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      const contentDisposition = response.headers?.['content-disposition'];
      let filename = 'dokumen.pdf';
      if (contentDisposition) {
        const utf8Match = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
        if (utf8Match && utf8Match[1]) {
          try {
            filename = decodeURIComponent(utf8Match[1]);
          } catch {
            filename = utf8Match[1];
          }
        } else {
          const fileNameMatch = contentDisposition.match(/filename\s*=\s*("?)([^";]+)\1/i);
          if (fileNameMatch && fileNameMatch[2]) {
            filename = fileNameMatch[2];
          }
        }
      }

      filename = String(filename || 'dokumen.pdf')
        .trim()
        .replace(/\.([A-Za-z0-9]{1,10})_+$/g, '.$1');

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();

      await incrementViewCount(guide.id);
      queryClient.invalidateQueries({ queryKey: ['panduan'] });
    } catch (error) {
      console.error('Failed to download guide', error);
      showAlert.error('Gagal mengunduh panduan');
    }
  };

  const handleOpenAddModal = () => {
    setModalMode('add');
    setFormData({ judul: '', kategori: 'umum', konten: '', is_active: true, file: null });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append('judul', formData.judul);
    data.append('kategori', formData.kategori);
    data.append('konten', formData.konten);
    data.append('is_active', formData.is_active ? 1 : 0);
    if (currentUser?.id) {
      data.append('user_id', currentUser.id);
    }
    if (formData.file) {
      data.append('file', formData.file);
    }

    try {
      if (modalMode === 'add') {
        await createGuide(data);
        showAlert.success('Panduan berhasil ditambahkan');
      } else {
        await updateGuide(formData.id, data);
        showAlert.success('Panduan berhasil diperbarui');
      }
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['panduan'] });
    } catch (error) {
      console.error('Failed to save guide', error);
      showAlert.error('Gagal menyimpan panduan');
    }
  };

  const filteredGuides = guides.filter((g) => {
    const matchesCategory = !filterCategory || filterCategory === 'semua' || g.kategori === filterCategory;
    const matchesSearch = !search ||
      g.judul?.toLowerCase().includes(search.toLowerCase()) ||
      g.konten?.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return {
    guides,
    filteredGuides,
    loading,
    search,
    setSearch,
    filterCategory,
    setFilterCategory,
    selectedGuide,
    setSelectedGuide,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    fetchGuides,
    handleDownload,
    handleOpenAddModal,
    handleSubmit
  };
};
