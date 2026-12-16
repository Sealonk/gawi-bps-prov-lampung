import { useState, useEffect, useMemo, useCallback } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
  getRapatTindakLanjut,
  deleteRapatTindakLanjut,
  updateRapatTindakLanjut,
  getRapatBookings,
  exportRapatTindakLanjut,
} from '../../../../services/rapatService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { RAPAT_TINDAK_LANJUT_ADMIN_ROLES } from '../../../../constants/roles';
import useDataTable from '../../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { usePegawaiLookup, useSatkerLookup } from '../../../../hooks/useMasterLookups';

/**
 * Custom Hook untuk mengelola data & aksi Tindak Lanjut Rapat.
 */
export const useTindakLanjut = () => {
  const { user } = useAuth();
  const isAdminRapat = useMemo(() => checkRole(user, RAPAT_TINDAK_LANJUT_ADMIN_ROLES), [user]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTahun, setFilterTahun] = useState('');
  const [filterSatuanKerja, setFilterSatuanKerja] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const { data: pegawaiList } = usePegawaiLookup();
  const [rapatList, setRapatList] = useState([]);
  const { data: satuanKerjaList } = useSatkerLookup();
  const [exporting, setExporting] = useState(false);

  const [formData, setFormData] = useState({
    uraian: '',
    status: 'belum',
    progress: 0,
    catatan: ''
  });

  const [picModalItem, setPicModalItem] = useState(null);
  const [picFormData, setPicFormData] = useState({
    status: 'sedang',
    progress: 0,
    catatan: ''
  });
  const [picSaving, setPicSaving] = useState(false);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const rapatRes = await getRapatBookings({ per_page: 500 });
        setRapatList(rapatRes.data?.data || rapatRes.data || []);
      } catch (error) {
        console.error('Gagal memuat daftar rapat:', error);
      }
    };
    fetchOptions();
  }, []);

  const filterParams = useMemo(() => ({
    status: filterStatus,
    tahun: filterTahun || '',
    satuan_kerja_kode: filterSatuanKerja || ''
  }), [filterStatus, filterTahun, filterSatuanKerja]);

  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData
  } = useDataTable({
    fetchService: getRapatTindakLanjut,
    filterParams,
    perPage: 50
  });

  const { yearOptions } = useFilterTahunOptions();

  const groupedRows = useMemo(() => {
    const map = new Map();
    (data || []).forEach((item) => {
      const bookingId = String(item.rapat_booking_id || '0');
      const fallbackLabel = String(bookingId + (item.rapat_booking?.nama_kegiatan ? ('_' + item.rapat_booking.nama_kegiatan) : '_unknown'));
      const key = bookingId !== '0' ? bookingId : fallbackLabel;
      if (!map.has(key)) {
        map.set(key, {
          key,
          rapat: item.rapat_booking || null,
          items: []
        });
      }
      map.get(key).items.push(item);
    });
    return Array.from(map.values());
  }, [data]);

  const currentUserNip = user?.nip_baru || user?.pegawai?.nip_baru || null;

  const isPicOf = useCallback((item) => {
    if (!item) return false;
    if (!currentUserNip) return false;
    const picNip = item.pic_nip_baru ?? item.penanggung_jawab_nip_baru ?? null;
    return String(picNip || '') === String(currentUserNip);
  }, [currentUserNip]);

  const canEditProgressOf = useCallback((item) => {
    return isAdminRapat || isPicOf(item);
  }, [isAdminRapat, isPicOf]);

  const handleOpenEdit = (item) => {
    if (!canEditProgressOf(item)) return;
    setEditingItem(item);
    setFormData({
      uraian: item.uraian,
      status: item.status,
      progress: item.progress || 0,
      catatan: item.catatan || ''
    });
  };

  const handleSubmit = async () => {
    try {
      if (editingItem) {
        await updateRapatTindakLanjut(editingItem.id, formData);
        showAlert.success('Tindak lanjut berhasil diperbarui');
      }
      setEditingItem(null);
      fetchData();
    } catch {
      showAlert.error('Gagal menyimpan data');
    }
  };

  const handleDelete = async (item) => {
    if (!canEditProgressOf(item)) {
      showAlert.error('Hanya PIC atau admin rapat yang dapat menghapus');
      return;
    }
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Tindak lanjut "${item.uraian}" akan dihapus.`
    );
    if (result.isConfirmed) {
      try {
        await deleteRapatTindakLanjut(item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch {
        showAlert.error('Gagal menghapus data');
      }
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterTahun) params.tahun = filterTahun;
      if (filterSatuanKerja) params.satuan_kerja_kode = filterSatuanKerja;
      if (filterStatus) params.status = filterStatus;

      const res = await exportRapatTindakLanjut(params);
      const cd = res.headers['content-disposition'] || '';
      let fileName = 'tindak-lanjut.xlsx';
      const match = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) fileName = match[1].replace(/['"]/g, '');
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      showAlert.error(error?.response?.data?.message || 'Gagal mengekspor data');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenPicModal = (item) => {
    if (!canEditProgressOf(item)) {
      showAlert.error('Hanya penanggung jawab atau admin rapat yang dapat menindaklanjuti');
      return;
    }
    setPicModalItem(item);
    setPicFormData({
      status: item.status && item.status !== 'belum' ? item.status : 'sedang',
      progress: item.progress || 0,
      catatan: item.catatan || ''
    });
  };

  const handleClosePicModal = () => {
    if (picSaving) return;
    setPicModalItem(null);
  };

  const handlePicSubmit = async () => {
    if (!picModalItem) return;
    setPicSaving(true);
    try {
      const payload = {
        status: picFormData.status,
        progress: Math.max(0, Math.min(100, parseInt(picFormData.progress) || 0)),
        catatan: picFormData.catatan || ''
      };
      if (payload.status === 'selesai' && payload.progress < 100) {
        payload.progress = 100;
      }
      await updateRapatTindakLanjut(picModalItem.id, payload);
      showAlert.success('Tindak lanjut berhasil diperbarui');
      setPicModalItem(null);
      fetchData();
    } catch {
      showAlert.error('Gagal memperbarui tindak lanjut');
    } finally {
      setPicSaving(false);
    }
  };

  return {
    filterStatus,
    setFilterStatus,
    filterTahun,
    setFilterTahun,
    filterSatuanKerja,
    setFilterSatuanKerja,
    satuanKerjaList,
    yearOptions,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    groupedRows,
    exporting,
    canEditProgressOf,
    editingItem,
    setEditingItem,
    formData,
    setFormData,
    handleSubmit,
    handleDelete,
    handleExport,
    picModalItem,
    picFormData,
    setPicFormData,
    picSaving,
    handleOpenPicModal,
    handleClosePicModal,
    handlePicSubmit
  };
};
