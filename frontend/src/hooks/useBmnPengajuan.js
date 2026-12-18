import { useState, useEffect, useCallback } from 'react';
import { showAlert } from '../lib/sweetalert';
import {
  getBmnPengajuans,
  getBmnPengajuanSummary,
  getBmnPengajuan,
  createBmnPengajuan,
  updateBmnPengajuan,
  approveBmnPengajuan,
  rejectBmnPengajuan,
  completeBmnPengajuan,
  deleteBmnPengajuan,
  getBmnBarangs,
  downloadBmnPengajuanTemplate,
  importBmnPengajuan,
  generateBmnBastPdf,
  triggerBlobDownload,
} from '../services/bmnService';
import { getSatuanKerja } from '../services/satuanKerjaService';

export default function useBmnPengajuan(user) {
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1, perPage: 10, total: 0 });
  const [summary, setSummary] = useState({
    total: 0,
    draf: 0,
    menunggu_persetujuan: 0,
    disetujui: 0,
    ditolak: 0,
    selesai: 0,
    meta: {},
  });

  // Filters
  const [search, setSearch] = useState('');
  const [filterSatker, setFilterSatker] = useState('');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const [filterJenis, setFilterJenis] = useState('');
  const [perPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Lookups
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [registeredBarangs, setRegisteredBarangs] = useState([]);

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalAction, setApprovalAction] = useState('approve');
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    getSatuanKerja()
      .then((res) => setSatuanKerjaList(Array.isArray(res?.data || res) ? res?.data || res : []))
      .catch(() => {});

    getBmnBarangs({ per_page: 250 })
      .then((res) => {
        const list = res?.data?.data || res?.data || [];
        setRegisteredBarangs(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await getBmnPengajuanSummary({
        satuan_kerja_kode: filterSatker || undefined,
        tahun: filterTahun || undefined,
      });
      if (res?.data) {
        setSummary(res.data);
        if (res.data.meta?.can_filter_satker === false && res.data.meta?.user_satker && !filterSatker) {
          setFilterSatker(res.data.meta.user_satker);
        }
      }
    } catch (err) {
      console.error('Failed to fetch pengajuan summary', err);
    }
  }, [filterSatker, filterTahun]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getBmnPengajuans({
        page: currentPage,
        per_page: perPage,
        search: search.trim() || undefined,
        satuan_kerja_kode: filterSatker || undefined,
        jenis_pengajuan: filterJenis || undefined,
        status: filterStatus || undefined,
        tahun: filterTahun || undefined,
      });
      if (res?.data) {
        setItems(res.data.data || []);
        setPagination({
          currentPage: res.data.current_page || 1,
          lastPage: res.data.last_page || 1,
          perPage: res.data.per_page || 10,
          total: res.data.total || 0,
        });
      }
    } catch (err) {
      showAlert.error('Gagal memuat pengajuan BMN', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, [currentPage, perPage, search, filterSatker, filterJenis, filterStatus, filterTahun]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const refreshAll = useCallback(() => {
    fetchData();
    fetchSummary();
  }, [fetchData, fetchSummary]);

  const handleOpenDetail = async (item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
    try {
      const res = await getBmnPengajuan(item.id);
      if (res?.data) setSelectedItem(res.data);
    } catch (err) {
      console.error('Failed to refresh detail', err);
    }
  };

  const handleSavePengajuan = async (formData, lampiranFile) => {
    setIsSubmitting(true);
    setFormErrors({});
    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') payload.append(k, v);
      });
      if (lampiranFile) payload.append('file_lampiran', lampiranFile);

      if (editingItem) {
        await updateBmnPengajuan(editingItem.id, payload);
        showAlert.success('Berhasil', 'Pengajuan BMN berhasil diperbarui');
      } else {
        await createBmnPengajuan(payload);
        showAlert.success('Berhasil', 'Pengajuan BMN berhasil dikirim');
      }
      setIsFormModalOpen(false);
      refreshAll();
    } catch (err) {
      if (err?.response?.status === 422 && err?.response?.data?.errors) {
        setFormErrors(err.response.data.errors);
        showAlert.error('Validasi Gagal', 'Silakan periksa kembali isian formulir');
      } else {
        showAlert.error('Gagal Menyimpan', err?.response?.data?.message || err.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProcessApproval = async (approvalData, bastFile) => {
    if (!selectedItem) return;
    setIsSubmitting(true);
    try {
      if (approvalAction === 'approve') {
        const payload = new FormData();
        if (approvalData.catatan_admin) payload.append('catatan_admin', approvalData.catatan_admin);
        if (approvalData.bast_nomor) payload.append('bast_nomor', approvalData.bast_nomor);
        if (bastFile) payload.append('bast_file', bastFile);
        await approveBmnPengajuan(selectedItem.id, payload);
        showAlert.success('Disetujui', 'Pengajuan BMN telah disetujui');
      } else {
        if (!approvalData.catatan_admin?.trim()) {
          showAlert.error('Alasan Penolakan Wajib Diisi');
          setIsSubmitting(false);
          return;
        }
        await rejectBmnPengajuan(selectedItem.id, { catatan_admin: approvalData.catatan_admin });
        showAlert.success('Ditolak', 'Pengajuan BMN telah ditolak');
      }
      setIsApprovalModalOpen(false);
      refreshAll();
    } catch (err) {
      showAlert.error('Gagal Memproses', err?.response?.data?.message || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (item) => {
    const labelAksi =
      item.jenis_pengajuan === 'penghapusan'
        ? 'Tandai penghapusan/pemusnahan selesai dan keluarkan aset dari inventaris aktif?'
        : `Tandai pengajuan "${item.nomor_pengajuan}" sebagai selesai?`;

    const res = await showAlert.confirm('Selesaikan Pengajuan?', labelAksi);
    if (!res.isConfirmed) return;
    try {
      await completeBmnPengajuan(item.id);
      showAlert.success('Selesai', 'Status pengajuan telah diperbarui menjadi Selesai');
      refreshAll();
    } catch (err) {
      showAlert.error('Gagal', err?.response?.data?.message || err.message);
    }
  };

  const handleDelete = async (item) => {
    const res = await showAlert.confirm('Hapus Pengajuan BMN?', `Pengajuan "${item.nomor_pengajuan}" akan dihapus permanen.`);
    if (!res.isConfirmed) return;
    try {
      await deleteBmnPengajuan(item.id);
      showAlert.success('Berhasil', 'Pengajuan BMN berhasil dihapus');
      refreshAll();
    } catch (err) {
      showAlert.error('Gagal', err?.response?.data?.message || err.message);
    }
  };

  const handleDownloadBastPdf = async (item) => {
    try {
      showAlert.loading('Menyusun dokumen berita acara PDF...');
      const res = await generateBmnBastPdf({
        bmn_pengajuan_id: item.id,
        bmn_barang_id: item.bmn_barang_id || undefined,
        jenis_dokumen: item.jenis_pengajuan === 'penghapusan' ? 'ba_pemusnahan' : 'bast',
      });
      triggerBlobDownload(res.data, `Dokumen_${item.nomor_pengajuan}.pdf`, 'application/pdf');
      showAlert.success('Berhasil', 'Dokumen PDF berhasil diunduh');
    } catch (err) {
      showAlert.error('Gagal Generate PDF', err?.response?.data?.message || err.message);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      showAlert.loading('Menyiapkan template Excel...');
      const res = await downloadBmnPengajuanTemplate();
      triggerBlobDownload(
        res.data,
        'Template_Import_Pengajuan_BMN.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      showAlert.success('Berhasil', 'Template Excel berhasil diunduh');
    } catch {
      showAlert.error('Gagal mengunduh template Excel');
    }
  };

  const handleImportFile = async (file) => {
    if (!file) return;
    try {
      showAlert.loading('Mengimpor data pengajuan BMN...');
      const res = await importBmnPengajuan(file);
      showAlert.success('Import Berhasil', res?.message || 'Data pengajuan BMN berhasil diimpor');
      refreshAll();
    } catch (err) {
      const errors = err?.response?.data?.errors;
      showAlert.error(
        'Gagal Import Data',
        Array.isArray(errors) && errors.length ? errors.slice(0, 3).join('\n') : err?.response?.data?.message || 'Gagal mengimpor file'
      );
    }
  };

  return {
    user, filterStatus, setFilterStatus, loading, isSubmitting,
    items, pagination, summary,
    search, setSearch, filterSatker, setFilterSatker, filterTahun, setFilterTahun,
    filterJenis, setFilterJenis, currentPage, setCurrentPage,
    satuanKerjaList, registeredBarangs,
    isFormModalOpen, setIsFormModalOpen, isDetailModalOpen, setIsDetailModalOpen,
    isApprovalModalOpen, setIsApprovalModalOpen, approvalAction, setApprovalAction,
    editingItem, setEditingItem, selectedItem, setSelectedItem, formErrors, setFormErrors,
    refreshAll, handleOpenDetail, handleSavePengajuan, handleProcessApproval,
    handleComplete, handleDelete, handleDownloadBastPdf, handleDownloadTemplate, handleImportFile,
  };
}