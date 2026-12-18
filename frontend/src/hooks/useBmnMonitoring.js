import { useState, useEffect, useCallback } from 'react';
import { showAlert } from '../lib/sweetalert';
import {
  getBmnBarangs,
  getBmnBarangSummary,
  getBmnBarang,
  createBmnBarang,
  updateBmnBarang,
  deleteBmnBarang,
  exportBmnBarangs,
  downloadBmnBarangTemplate,
  importBmnBarang,
  storeBmnTracking,
  generateBmnBastPdf,
  generateBmnBatchQrLabels,
  triggerBlobDownload,
} from '../services/bmnService';
import { getSatuanKerja } from '../services/satuanKerjaService';

export const INITIAL_BARANG_FORM = {
  kategori: 'tik',
  jenis_bmn: 'Laptop',
  satuan_kerja_kode: '1800',
  kode_barang: '',
  nup: '',
  nama_barang: '',
  merk: '',
  tipe: '',
  kondisi: 'Baik',
  tanggal_perolehan: '',
  nilai_perolehan: '',
  status_penggunaan: 'Digunakan Sendiri untuk Operasional',
  no_psp: '',
  tanggal_psp: '',
  nama_pengguna: '',
  lokasi_ruangan: '',
  bast_nomor: '',
  bast_tanggal: '',
  catatan: '',
};

export default function useBmnMonitoring() {
  const [activeTab, setActiveTab] = useState('tik');
  const [chartView, setChartView] = useState('kategori');
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 10,
    total: 0,
  });

  const [summary, setSummary] = useState({
    total_barang: 0,
    total_tik: 0,
    total_non_tik: 0,
    kondisi_baik: 0,
    kondisi_rusak_ringan: 0,
    kondisi_rusak_berat: 0,
    total_nilai: 0,
    total_nilai_tik: 0,
    total_nilai_non_tik: 0,
    jenis_list: [],
    readiness: {},
    meta: {},
  });

  // Filters
  const [filterSatker, setFilterSatker] = useState('');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const [filterKategori, setFilterKategori] = useState('');
  const [search, setSearch] = useState('');
  const [filterKondisi, setFilterKondisi] = useState('');
  const [perPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [satuanKerjaList, setSatuanKerjaList] = useState([]);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isClearanceModalOpen, setIsClearanceModalOpen] = useState(false);

  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [qrBatchItems, setQrBatchItems] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    getSatuanKerja()
      .then((res) => {
        const data = res?.data || res || [];
        setSatuanKerjaList(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await getBmnBarangSummary({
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
      console.error('Failed to fetch BMN summary', err);
    }
  }, [filterSatker, filterTahun]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        per_page: perPage,
        search: search.trim() || undefined,
        satuan_kerja_kode: filterSatker || undefined,
        kondisi: filterKondisi || undefined,
        tahun: filterTahun || undefined,
        sort_by: 'id',
        sort_order: 'desc',
      };
      if (filterKategori) {
        params.kategori = filterKategori;
      } else if (activeTab !== 'all') {
        params.kategori = activeTab;
      }

      const res = await getBmnBarangs(params);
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
      showAlert.error('Gagal memuat data BMN', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, [activeTab, filterKategori, currentPage, perPage, search, filterSatker, filterKondisi, filterTahun]);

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

  const handleOpenDetailModal = async (item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
    try {
      const res = await getBmnBarang(item.id);
      if (res?.data) setSelectedItem(res.data);
    } catch (err) {
      console.error('Failed to refresh BMN detail', err);
    }
  };

  const handleSaveBarang = async (formData, bastFile, fotoBarangFile) => {
    setIsSubmitting(true);
    setFormErrors({});
    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (val !== null && val !== undefined && val !== '') {
          payload.append(key, val);
        }
      });
      if (bastFile) payload.append('bast_file', bastFile);
      if (fotoBarangFile) payload.append('foto_barang', fotoBarangFile);

      if (editingItem) {
        await updateBmnBarang(editingItem.id, payload);
        showAlert.success('Berhasil', 'Data aset BMN berhasil diperbarui');
      } else {
        await createBmnBarang(payload);
        showAlert.success('Berhasil', 'Data aset BMN baru berhasil ditambahkan');
      }
      setIsFormModalOpen(false);
      refreshAll();
    } catch (err) {
      if (err?.response?.status === 422 && err?.response?.data?.errors) {
        setFormErrors(err.response.data.errors);
        showAlert.error('Validasi Gagal', 'Silakan periksa kembali input formulir');
      } else {
        showAlert.error('Terjadi Kesalahan', err?.response?.data?.message || err.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBarang = async (item) => {
    const confirm = await showAlert.confirm(
      'Hapus Aset BMN?',
      `Aset "${item.nama_barang}" (NUP: ${item.nup}) akan dihapus secara permanen.`
    );
    if (!confirm.isConfirmed) return;
    try {
      await deleteBmnBarang(item.id);
      showAlert.success('Berhasil', 'Data aset BMN berhasil dihapus');
      setSelectedIds((prev) => prev.filter((id) => id !== item.id));
      refreshAll();
    } catch (err) {
      showAlert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
    }
  };

  const handleSaveTracking = async (barangId, trackingForm, fotoFile) => {
    setIsSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(trackingForm).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') payload.append(k, v);
      });
      if (fotoFile) payload.append('foto_kondisi', fotoFile);

      await storeBmnTracking(barangId, payload);
      showAlert.success('Riwayat Tercatat', 'Pembaruan kondisi / mutasi aset berhasil disimpan');
      setIsTrackingModalOpen(false);
      refreshAll();
      if (isDetailModalOpen && selectedItem?.id === barangId) {
        const res = await getBmnBarang(barangId);
        if (res?.data) setSelectedItem(res.data);
      }
    } catch (err) {
      showAlert.error('Gagal Menyimpan Riwayat', err?.response?.data?.message || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenBatchQr = async (targetItems) => {
    try {
      const ids = targetItems.map((i) => i.id);
      const res = await generateBmnBatchQrLabels({ barang_ids: ids });
      setQrBatchItems(res?.data?.length ? res.data : targetItems);
    } catch {
      setQrBatchItems(targetItems);
    }
    setIsQrModalOpen(true);
  };

  const handleDownloadBastPdf = async (barang, jenisDokumen = 'bast') => {
    try {
      showAlert.loading('Menyusun dokumen PDF...');
      const res = await generateBmnBastPdf({
        bmn_barang_id: barang.id,
        jenis_dokumen: jenisDokumen,
      });
      const prefix = jenisDokumen === 'bhst' ? 'BHST' : 'BAST';
      triggerBlobDownload(res.data, `${prefix}_${barang.kode_barang}_${barang.nup}.pdf`, 'application/pdf');
      showAlert.success('Dokumen Siap', `Berkas ${prefix} berhasil diunduh`);
    } catch (err) {
      showAlert.error('Gagal Generate PDF', err?.response?.data?.message || err.message);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      showAlert.loading('Menyiapkan template Excel Master BMN...');
      const res = await downloadBmnBarangTemplate();
      triggerBlobDownload(
        res.data,
        'Template_Import_Master_BMN.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      showAlert.success('Berhasil', 'Template Excel Master BMN berhasil diunduh');
    } catch {
      showAlert.error('Gagal', 'Tidak dapat mengunduh template Excel');
    }
  };

  const handleImportExcel = async (file) => {
    if (!file) return;
    try {
      showAlert.loading('Mengimpor master inventaris BMN...');
      const res = await importBmnBarang(file);
      showAlert.success('Import Selesai', res?.message || 'Data inventaris BMN berhasil diimpor');
      refreshAll();
    } catch (err) {
      const errors = err?.response?.data?.errors;
      showAlert.error(
        'Gagal Import Excel',
        Array.isArray(errors) && errors.length ? errors.slice(0, 3).join('\n') : err?.response?.data?.message || err.message
      );
    }
  };

  const handleExportCsv = async () => {
    try {
      showAlert.loading('Menyiapkan berkas ekspor Excel...');
      const params = {
        satuan_kerja_kode: filterSatker || undefined,
        kondisi: filterKondisi || undefined,
        tahun: filterTahun || undefined,
        ...(activeTab !== 'all' ? { kategori: activeTab } : {}),
      };
      const res = await exportBmnBarangs(params);
      const blobData = res?.data instanceof Blob ? res.data : res;
      triggerBlobDownload(
        blobData,
        `Data_Inventaris_BMN_${activeTab}_${new Date().toISOString().slice(0, 10)}.xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      showAlert.success('Ekspor Selesai', 'Data inventaris BMN berhasil diunduh (.xlsx)');
    } catch (err) {
      showAlert.error('Gagal Ekspor', err?.response?.data?.message || err.message);
    }
  };

  return {
    activeTab, setActiveTab, chartView, setChartView, loading, isSubmitting,
    items, selectedIds, setSelectedIds, pagination, summary,
    filterSatker, setFilterSatker, filterTahun, setFilterTahun, filterKategori, setFilterKategori,
    search, setSearch, filterKondisi, setFilterKondisi, currentPage, setCurrentPage,
    satuanKerjaList,
    isFormModalOpen, setIsFormModalOpen, isDetailModalOpen, setIsDetailModalOpen,
    isTrackingModalOpen, setIsTrackingModalOpen, isQrModalOpen, setIsQrModalOpen,
    isScanModalOpen, setIsScanModalOpen, isClearanceModalOpen, setIsClearanceModalOpen,
    editingItem, setEditingItem, selectedItem, setSelectedItem, qrBatchItems, formErrors, setFormErrors,
    refreshAll, handleOpenDetailModal, handleSaveBarang, handleDeleteBarang,
    handleSaveTracking, handleOpenBatchQr, handleDownloadBastPdf,
    handleDownloadTemplate, handleImportExcel, handleExportCsv,
  };
}