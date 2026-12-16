import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Check,
  Info,
  Upload,
  Pencil,
  Trash2,
  Download,
  AlertCircle,
  RefreshCw,
  Layers,
  FileCheck,
  ShieldCheck,
  Package,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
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
} from '../../services/bmnService';
import { getSatuanKerja } from '../../services/satuanKerjaService';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { useAuth } from '../../contexts/AuthContext';

const JENIS_PENGAJUAN_LABELS = {
  peminjaman: 'Peminjaman Sementara',
  penyerahan: 'Penyerahan (BAST)',
  pemeliharaan: 'Pemeliharaan / Perbaikan',
  pengadaan_baru: 'Usulan Pengadaan Baru',
};

const STATUS_LABELS = {
  draf: 'Draft',
  menunggu_persetujuan: 'Menunggu Persetujuan',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  selesai: 'Selesai',
};

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? dateStr
      : d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
  } catch {
    return dateStr;
  }
};

const BmnPengajuan = () => {
  const { user } = useAuth();
  const { yearOptions } = useFilterTahunOptions();
  const fileInputRef = useRef(null);

  // Status Tab Filter
  const [filterStatus, setFilterStatus] = useState('');

  // List & Pagination State
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 10,
    total: 0,
  });

  const [summary, setSummary] = useState({
    total: 0,
    draf: 0,
    menunggu_persetujuan: 0,
    disetujui: 0,
    ditolak: 0,
    selesai: 0,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [filterSatker, setFilterSatker] = useState('');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const [filterJenis, setFilterJenis] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Lookups
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [registeredBarangs, setRegisteredBarangs] = useState([]);

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalAction, setApprovalAction] = useState('approve'); // 'approve' | 'reject'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  // Form State
  const initialFormState = {
    kategori: 'tik',
    jenis_pengajuan: 'peminjaman',
    bmn_barang_id: '',
    satuan_kerja_kode: '1800',
    nama_barang: '',
    jenis_bmn: 'Laptop',
    merk_tipe: '',
    jumlah: 1,
    pemohon_nama: user?.name || '',
    pemohon_nip_baru: user?.nip_baru || '',
    pemohon_email: user?.email || '',
    keperluan: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    status: 'menunggu_persetujuan',
  };
  const [formData, setFormData] = useState(initialFormState);
  const [lampiranFile, setLampiranFile] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Approval Form State
  const [approvalData, setApprovalData] = useState({
    catatan_admin: '',
    bast_nomor: '',
  });
  const [approvalBastFile, setApprovalBastFile] = useState(null);

  // Load Lookups
  useEffect(() => {
    getSatuanKerja()
      .then((res) => {
        const data = res?.data || res || [];
        setSatuanKerjaList(Array.isArray(data) ? data : []);
      })
      .catch(() => { });

    getBmnBarangs({ per_page: 100 })
      .then((res) => {
        const data = res?.data?.data || res?.data || [];
        setRegisteredBarangs(Array.isArray(data) ? data : []);
      })
      .catch(() => { });
  }, []);

  // Fetch Summary
  const fetchSummary = useCallback(async () => {
    try {
      const res = await getBmnPengajuanSummary({
        satuan_kerja_kode: filterSatker || undefined,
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
  }, [filterSatker]);

  // Fetch Items
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        per_page: perPage,
        search: search.trim() || undefined,
        satuan_kerja_kode: filterSatker || undefined,
        jenis_pengajuan: filterJenis || undefined,
        status: filterStatus || undefined,
        tahun: filterTahun || undefined,
      };

      const res = await getBmnPengajuans(params);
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

  const handleSelectBarang = (barangId) => {
    if (!barangId) {
      setFormData((prev) => ({
        ...prev,
        bmn_barang_id: '',
      }));
      return;
    }
    const barang = registeredBarangs.find((b) => String(b.id) === String(barangId));
    if (barang) {
      setFormData((prev) => ({
        ...prev,
        bmn_barang_id: barang.id,
        kategori: barang.kategori,
        jenis_bmn: barang.jenis_bmn,
        nama_barang: barang.nama_barang,
        merk_tipe: barang.merk + (barang.tipe ? ` ${barang.tipe}` : ''),
        satuan_kerja_kode: barang.satuan_kerja_kode || prev.satuan_kerja_kode,
      }));
    }
  };

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setFormData({
      ...initialFormState,
      pemohon_nama: user?.name || '',
      pemohon_nip_baru: user?.nip_baru || '',
      pemohon_email: user?.email || '',
    });
    setLampiranFile(null);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      kategori: item.kategori || 'tik',
      jenis_pengajuan: item.jenis_pengajuan || 'peminjaman',
      bmn_barang_id: item.bmn_barang_id || '',
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      nama_barang: item.nama_barang || '',
      jenis_bmn: item.jenis_bmn || '',
      merk_tipe: item.merk_tipe || '',
      jumlah: item.jumlah || 1,
      pemohon_nama: item.pemohon_nama || '',
      pemohon_nip_baru: item.pemohon_nip_baru || '',
      pemohon_email: item.pemohon_email || '',
      keperluan: item.keperluan || '',
      tanggal_mulai: item.tanggal_mulai ? item.tanggal_mulai.slice(0, 10) : '',
      tanggal_selesai: item.tanggal_selesai ? item.tanggal_selesai.slice(0, 10) : '',
      status: item.status || 'menunggu_persetujuan',
    });
    setLampiranFile(null);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenDetailModal = async (item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
    try {
      const res = await getBmnPengajuan(item.id);
      if (res?.data) {
        setSelectedItem(res.data);
      }
    } catch (err) {
      console.error('Failed to refresh pengajuan detail', err);
    }
  };

  const handleOpenApprovalModal = (item, action) => {
    setSelectedItem(item);
    setApprovalAction(action);
    setApprovalData({
      catatan_admin: '',
      bast_nomor: '',
    });
    setApprovalBastFile(null);
    setIsApprovalModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormErrors({});

    try {
      const data = new FormData();
      Object.keys(formData).forEach((key) => {
        if (formData[key] !== null && formData[key] !== undefined && formData[key] !== '') {
          data.append(key, formData[key]);
        }
      });

      if (lampiranFile) {
        data.append('file_lampiran', lampiranFile);
      }

      if (editingItem) {
        await updateBmnPengajuan(editingItem.id, data);
        showAlert.success('Berhasil', 'Pengajuan BMN berhasil diperbarui');
      } else {
        await createBmnPengajuan(data);
        showAlert.success('Berhasil', 'Pengajuan BMN berhasil diajukan');
      }

      setIsFormModalOpen(false);
      fetchData();
      fetchSummary();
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

  const handleApprovalSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;

    setIsSubmitting(true);
    try {
      if (approvalAction === 'approve') {
        const data = new FormData();
        if (approvalData.catatan_admin) data.append('catatan_admin', approvalData.catatan_admin);
        if (approvalData.bast_nomor) data.append('bast_nomor', approvalData.bast_nomor);
        if (approvalBastFile) data.append('bast_file', approvalBastFile);

        await approveBmnPengajuan(selectedItem.id, data);
        showAlert.success('Disetujui', 'Pengajuan BMN telah disetujui');
      } else {
        if (!approvalData.catatan_admin) {
          showAlert.error('Alasan Penolakan Wajib Diisi');
          setIsSubmitting(false);
          return;
        }
        await rejectBmnPengajuan(selectedItem.id, {
          catatan_admin: approvalData.catatan_admin,
        });
        showAlert.success('Ditolak', 'Pengajuan BMN telah ditolak');
      }

      setIsApprovalModalOpen(false);
      fetchData();
      fetchSummary();
    } catch (err) {
      showAlert.error('Gagal Memproses', err?.response?.data?.message || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (item) => {
    const result = await showAlert.confirm(
      'Selesaikan Pengajuan?',
      `Tandai pengajuan "${item.nomor_pengajuan}" sebagai selesai? (Aset peminjaman telah kembali / pemeliharaan selesai).`
    );

    if (result.isConfirmed) {
      try {
        await completeBmnPengajuan(item.id);
        showAlert.success('Selesai', 'Status pengajuan telah diubah menjadi Selesai');
        fetchData();
        fetchSummary();
      } catch (err) {
        showAlert.error('Gagal', err?.response?.data?.message || err.message);
      }
    }
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Pengajuan BMN?',
      `Pengajuan "${item.nomor_pengajuan}" akan dihapus permanen.`
    );

    if (result.isConfirmed) {
      try {
        await deleteBmnPengajuan(item.id);
        showAlert.success('Berhasil', 'Pengajuan BMN berhasil dihapus');
        fetchData();
        fetchSummary();
      } catch (err) {
        showAlert.error('Gagal', err?.response?.data?.message || err.message);
      }
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      showAlert.loading('Sedang menyiapkan template Excel...');
      const response = await downloadBmnPengajuanTemplate();
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Template_Import_Pengajuan_BMN.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showAlert.success('Template berhasil diunduh');
    } catch (err) {
      console.error('Download template error:', err);
      showAlert.error('Gagal mengunduh template Excel');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      showAlert.loading('Sedang mengimpor data pengajuan BMN...');
      const res = await importBmnPengajuan(file);
      showAlert.success(res.message || 'Import data pengajuan BMN berhasil!');
      fetchData();
      fetchSummary();
    } catch (err) {
      console.error('Import error:', err);
      const errors = err?.response?.data?.errors;
      if (Array.isArray(errors) && errors.length > 0) {
        showAlert.error({
          title: 'Gagal Import Data',
          text: errors.slice(0, 3).join('\n') + (errors.length > 3 ? `\n...dan ${errors.length - 3} kesalahan lainnya` : ''),
        });
      } else {
        showAlert.error(err?.response?.data?.message || 'Gagal mengimpor file Excel');
      }
    } finally {
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        {/* PageHeader persis seperti Permohonan Penugasan di GAWI */}
        <PageHeader
          icon={<FileText size={22} />}
          title="Pengajuan BMN"
          subtitle="Kelola permohonan peminjaman, penyerahan BAST, pemeliharaan, dan pengadaan BMN."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'BMN', to: '#' },
            { label: 'Pengajuan', to: '/bmn/pengajuan' },
          ]}
        />

        {/* Card Utama Pembungkus Segmen Tabs, Toolbar, dan Tabel */}
        <Card className="p-5">
          {/* Segmented Status Tabs / Filter Pills persis Screenshot 1 */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
            {[
              {
                key: '',
                label: 'Semua',
                count: summary.total,
                icon: <Layers size={14} />,
                activeClass: 'bg-primary text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300',
              },
              {
                key: 'draf',
                label: 'Draft',
                count: summary.draf,
                icon: <Pencil size={14} />,
                activeClass: 'bg-slate-700 text-white dark:bg-slate-600 shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
              },
              {
                key: 'menunggu_persetujuan',
                label: 'Menunggu Verifikasi',
                count: summary.menunggu_persetujuan,
                icon: <Clock size={14} />,
                activeClass: 'bg-blue-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
              },
              {
                key: 'disetujui',
                label: 'Disetujui',
                count: summary.disetujui,
                icon: <ShieldCheck size={14} />,
                activeClass: 'bg-emerald-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
              },
              {
                key: 'ditolak',
                label: 'Ditolak',
                count: summary.ditolak,
                icon: <AlertCircle size={14} />,
                activeClass: 'bg-red-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300',
              },
              {
                key: 'selesai',
                label: 'Selesai',
                count: summary.selesai,
                icon: <FileCheck size={14} />,
                activeClass: 'bg-indigo-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
              },
            ].map((tab) => {
              const isActive = filterStatus === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilterStatus(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${isActive ? tab.activeClass : tab.inactiveClass
                    }`}
                >
                  <span className="shrink-0">{tab.icon}</span>
                  <span>{tab.label}</span>
                  <span
                    className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${isActive ? tab.badgeActiveClass : tab.badgeInactiveClass
                      }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter Toolbar persis baris kedua Screenshot 1 */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search Input */}
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari nomor, pemohon, barang..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {/* Satuan Kerja Dropdown */}
              <div className="w-48 sm:w-56">
                <Select
                  value={filterSatker}
                  onChange={(e) => {
                    setFilterSatker(e.target.value);
                    setCurrentPage(1);
                  }}
                  disabled={summary.meta?.can_filter_satker === false}
                  className="w-full h-10 text-sm rounded-xl disabled:bg-gray-100 disabled:opacity-85"
                >
                  <option value="">Semua Satuan Kerja</option>
                  {satuanKerjaList.map((satker) => (
                    <option key={satker.kode} value={satker.kode}>
                      [{satker.kode}] {satker.nama}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Tahun Dropdown */}
              <div className="w-28">
                <Select
                  value={filterTahun}
                  onChange={(e) => {
                    setFilterTahun(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  {(yearOptions || [new Date().getFullYear().toString()]).map((th) => (
                    <option key={th} value={th}>
                      {th}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {/* Tombol Aksi Kanan: + Tambah dan Aksi Lainnya */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Hidden file input for Excel import */}
              <input
                type="file"
                ref={fileInputRef}
                accept=".xlsx,.xls,.csv"
                onChange={handleImportFile}
                className="hidden"
              />

              <Button
                variant="primary"
                onClick={handleOpenCreateModal}
                className="flex items-center gap-1.5 h-10 px-4 rounded-xl shadow-xs"
              >
                <Plus size={16} />
                <span>Tambah</span>
              </Button>

              <ActionDropdown
                label="Aksi Lainnya"
                items={[
                  {
                    label: 'Unduh Template Excel',
                    icon: <Download size={14} />,
                    onClick: handleDownloadTemplate,
                  },
                  {
                    label: 'Import Data Excel',
                    icon: <Upload size={14} />,
                    onClick: () => fileInputRef.current?.click(),
                  },
                  { divider: true },
                  {
                    label: 'Muat Ulang',
                    icon: <RefreshCw size={14} />,
                    onClick: () => {
                      fetchData();
                      fetchSummary();
                    },
                  },
                ]}
              />
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">NO</TableHeaderCell>
                  <TableHeaderCell>NOMOR PENGAJUAN</TableHeaderCell>
                  <TableHeaderCell>JENIS LAYANAN</TableHeaderCell>
                  <TableHeaderCell>NAMA BARANG</TableHeaderCell>
                  <TableHeaderCell>PEMOHON & SATKER</TableHeaderCell>
                  <TableHeaderCell>PERMOHONAN DIBUAT</TableHeaderCell>
                  <TableHeaderCell className="text-center">STATUS</TableHeaderCell>
                  <TableHeaderCell className="text-center">AKSI</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-36 text-center text-gray-500 dark:text-gray-400">
                      Tidak ada data ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, index) => {
                    const rowNumber = (pagination.currentPage - 1) * pagination.perPage + index + 1;

                    return (
                      <TableRow key={item.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                        <TableCell className="text-center text-xs font-medium text-gray-500">
                          {rowNumber}
                        </TableCell>

                        {/* Nomor Pengajuan */}
                        <TableCell className="font-mono text-xs font-semibold text-primary">
                          {item.nomor_pengajuan}
                        </TableCell>

                        {/* Jenis Layanan */}
                        <TableCell className="text-xs">
                          <span className="font-medium text-gray-800 dark:text-gray-200">
                            {JENIS_PENGAJUAN_LABELS[item.jenis_pengajuan] || item.jenis_pengajuan}
                          </span>
                        </TableCell>

                        {/* Nama Barang */}
                        <TableCell className="text-xs">
                          <div className="flex flex-col">
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {item.nama_barang}
                            </span>
                            <span className="text-[11px] text-gray-400">
                              {item.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'}
                              {item.merk_tipe ? ` • ${item.merk_tipe}` : ''}
                            </span>
                          </div>
                        </TableCell>

                        {/* Pemohon & Satker */}
                        <TableCell className="text-xs">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-800 dark:text-gray-200">
                              {item.pemohon_nama}
                            </span>
                            <span className="text-[11px] text-gray-400">
                              [{item.satuan_kerja_kode}] {item.nama_satker}
                            </span>
                          </div>
                        </TableCell>

                        {/* Permohonan Dibuat */}
                        <TableCell className="text-xs text-gray-600 dark:text-gray-300">
                          {formatDateIndo(item.created_at)}
                        </TableCell>

                        {/* Status Badge & Overdue Warning */}
                        <TableCell className="text-center">
                          {(() => {
                            const isOverdue =
                              item.status === 'disetujui' &&
                              item.jenis_pengajuan === 'peminjaman' &&
                              item.tanggal_selesai &&
                              new Date(item.tanggal_selesai) < new Date(new Date().setHours(0, 0, 0, 0));

                            return (
                              <div className="flex flex-col items-center gap-1">
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${item.status === 'disetujui'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                    : item.status === 'selesai'
                                      ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300'
                                      : item.status === 'ditolak'
                                        ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                                        : item.status === 'draf'
                                          ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                          : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                                    }`}
                                >
                                  {STATUS_LABELS[item.status] || item.status}
                                </span>
                                {isOverdue && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/60 px-2 py-0.5 rounded-full border border-red-200 dark:border-red-800 animate-pulse">
                                    ⚠️ Lewat Jatuh Tempo
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </TableCell>

                        {/* Aksi */}
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenDetailModal(item)}
                              title="Lihat Detail"
                              className="size-7 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                            >
                              <Info size={15} />
                            </button>

                            {/* Approval actions for Admin */}
                            {item.status === 'menunggu_persetujuan' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenApprovalModal(item, 'approve')}
                                  title="Setujui"
                                  className="size-7 rounded-lg text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 flex items-center justify-center transition-colors"
                                >
                                  <CheckCircle2 size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenApprovalModal(item, 'reject')}
                                  title="Tolak"
                                  className="size-7 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center transition-colors"
                                >
                                  <XCircle size={15} />
                                </button>
                              </>
                            )}

                            {/* Mark Selesai */}
                            {item.status === 'disetujui' && (
                              <button
                                type="button"
                                onClick={() => handleComplete(item)}
                                title="Tandai Selesai"
                                className="size-7 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 flex items-center justify-center transition-colors"
                              >
                                <Check size={15} />
                              </button>
                            )}

                            {/* Edit & Hapus if draft/pending */}
                            {(item.status === 'draf' || item.status === 'menunggu_persetujuan') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(item)}
                                  title="Edit"
                                  className="size-7 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 flex items-center justify-center transition-colors"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item)}
                                  title="Hapus"
                                  className="size-7 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center transition-colors"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Footer Pagination persis Screenshot 1 */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800 mt-4 text-xs text-gray-500 dark:text-gray-400">
            <div>
              Menampilkan {items.length > 0 ? (pagination.currentPage - 1) * pagination.perPage + 1 : 0} sampai{' '}
              {Math.min(pagination.currentPage * pagination.perPage, pagination.total)} dari {pagination.total} data
            </div>

            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.lastPage}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* MODAL FORM BUAT / EDIT PENGAJUAN BMN                      */}
      {/* ========================================================= */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => !isSubmitting && setIsFormModalOpen(false)}
        title={editingItem ? 'Edit Permohonan BMN' : 'Formulir Pengajuan BMN'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Jenis Layanan Pengajuan <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.jenis_pengajuan}
                onChange={(e) => setFormData({ ...formData, jenis_pengajuan: e.target.value })}
                className="w-full text-sm rounded-xl"
              >
                <option value="peminjaman">Peminjaman / Penggunaan Sementara</option>
                <option value="penyerahan">Penyerahan (Penetapan Pemegang BAST)</option>
                <option value="pemeliharaan">Pemeliharaan / Perbaikan BMN Rusak</option>
                <option value="pengadaan_baru">Usulan Kebutuhan / Pengadaan Baru</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Kategori BMN <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.kategori}
                onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                className="w-full text-sm rounded-xl"
              >
                <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
                <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
              </Select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Pilih dari Daftar Aset BMN Terdaftar (Opsional)
              </label>
              <Select
                value={formData.bmn_barang_id || ''}
                onChange={(e) => handleSelectBarang(e.target.value)}
                className="w-full text-sm rounded-xl"
              >
                <option value="">-- Pilih Aset Terdaftar atau Isi Manual di Bawah --</option>
                {registeredBarangs.map((b) => (
                  <option key={b.id} value={b.id}>
                    [{b.kode_barang} / {b.nup}] {b.nama_barang} ({b.jenis_bmn} - Kondisi: {b.kondisi})
                  </option>
                ))}
              </Select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nama Barang <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Laptop Lenovo ThinkPad T14 / Camera Sony Alpha"
                value={formData.nama_barang}
                onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                required
              />
              {formErrors.nama_barang && (
                <p className="text-xs text-red-500 mt-1">{formErrors.nama_barang[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Merk / Spesifikasi
              </label>
              <input
                type="text"
                placeholder="Contoh: Dell Latitude 5430 Core i5"
                value={formData.merk_tipe}
                onChange={(e) => setFormData({ ...formData, merk_tipe: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Satuan Kerja Pemohon
              </label>
              <Select
                value={formData.satuan_kerja_kode}
                onChange={(e) => setFormData({ ...formData, satuan_kerja_kode: e.target.value })}
                className="w-full text-sm rounded-xl"
              >
                <option value="">Pilih Satker</option>
                {satuanKerjaList.map((satker) => (
                  <option key={satker.kode} value={satker.kode}>
                    [{satker.kode}] {satker.nama}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nama Pemohon <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.pemohon_nama}
                onChange={(e) => setFormData({ ...formData, pemohon_nama: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                NIP Baru Pemohon
              </label>
              <input
                type="text"
                placeholder="18 digit NIP Baru"
                value={formData.pemohon_nip_baru}
                onChange={(e) => setFormData({ ...formData, pemohon_nip_baru: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Tanggal Mulai (Penggunaan / Perbaikan)
              </label>
              <input
                type="date"
                value={formData.tanggal_mulai}
                onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Tanggal Selesai (Khusus Peminjaman)
              </label>
              <input
                type="date"
                value={formData.tanggal_selesai}
                onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Keperluan / Uraian Alasan Pengajuan <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                placeholder="Jelaskan kebutuhan operasional atau rincian kerusakan..."
                value={formData.keperluan}
                onChange={(e) => setFormData({ ...formData, keperluan: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Unggah Surat Permohonan / Berkas Lampiran (PDF / Gambar)
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={(e) => setLampiranFile(e.target.files[0] || null)}
                className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFormModalOpen(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="flex items-center gap-2"
            >
              {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
              <span>{editingItem ? 'Simpan Perubahan' : 'Kirim Pengajuan'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL APPROVAL / REJECT PENGAJUAN                         */}
      {/* ========================================================= */}
      <Modal
        isOpen={isApprovalModalOpen}
        onClose={() => !isSubmitting && setIsApprovalModalOpen(false)}
        title={approvalAction === 'approve' ? 'Persetujuan Pengajuan BMN' : 'Penolakan Pengajuan BMN'}
        size="lg"
      >
        <form onSubmit={handleApprovalSubmit} className="space-y-4">
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {approvalAction === 'approve'
              ? `Anda akan menyetujui permohonan ${selectedItem?.nomor_pengajuan} (${selectedItem?.nama_barang}).`
              : `Masukkan alasan penolakan permohonan ${selectedItem?.nomor_pengajuan}.`}
          </p>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {approvalAction === 'approve' ? 'Catatan Persetujuan (Opsional)' : 'Alasan Penolakan'}
              {approvalAction === 'reject' && <span className="text-red-500">*</span>}
            </label>
            <textarea
              rows={3}
              placeholder={
                approvalAction === 'approve'
                  ? 'Catatan persetujuan...'
                  : 'Alasan penolakan pengajuan...'
              }
              value={approvalData.catatan_admin}
              onChange={(e) => setApprovalData({ ...approvalData, catatan_admin: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              required={approvalAction === 'reject'}
            />
          </div>

          {approvalAction === 'approve' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Nomor BAST (Opsional jika ada serah terima resmi)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: BAST-BMN/1800/2026/020"
                  value={approvalData.bast_nomor}
                  onChange={(e) => setApprovalData({ ...approvalData, bast_nomor: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Unggah Berkas BAST Bertanda Tangan (PDF / JPG)
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setApprovalBastFile(e.target.files[0] || null)}
                  className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsApprovalModalOpen(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant={approvalAction === 'approve' ? 'primary' : 'danger'}
              size="sm"
              disabled={isSubmitting}
              className="flex items-center gap-2"
            >
              {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
              <span>{approvalAction === 'approve' ? 'Konfirmasi Setujui' : 'Konfirmasi Tolak'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL DETAIL PENGAJUAN BMN                                */}
      {/* ========================================================= */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Detail Pengajuan BMN"
        size="lg"
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="flex items-start justify-between border-b pb-3 border-gray-100 dark:border-gray-800">
              <div>
                <span className="font-mono text-sm font-bold text-primary">
                  {selectedItem.nomor_pengajuan}
                </span>
                <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                  {selectedItem.nama_barang}
                </h3>
                <p className="text-xs text-gray-500">
                  Diajukan pada {formatDateIndo(selectedItem.created_at)} oleh {selectedItem.pemohon_nama}
                </p>
              </div>

              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                {STATUS_LABELS[selectedItem.status] || selectedItem.status}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Jenis Layanan</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {JENIS_PENGAJUAN_LABELS[selectedItem.jenis_pengajuan] || selectedItem.jenis_pengajuan}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Kategori BMN</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedItem.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Satuan Kerja</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  [{selectedItem.satuan_kerja_kode}] {selectedItem.nama_satker}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Pemohon</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedItem.pemohon_nama}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Periode Peminjaman</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {formatDateIndo(selectedItem.tanggal_mulai)} s.d.{' '}
                  {formatDateIndo(selectedItem.tanggal_selesai)}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Spesifikasi / Merk</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedItem.merk_tipe || '-'}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-3 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Keperluan & Alasan</span>
                <p className="text-gray-700 dark:text-gray-300 mt-0.5 whitespace-pre-wrap">
                  {selectedItem.keperluan}
                </p>
              </div>

              {selectedItem.catatan_admin && (
                <div className="col-span-2 sm:col-span-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-2.5 rounded-xl">
                  <span className="text-amber-800 dark:text-amber-300 block font-semibold">
                    Catatan Administrator
                  </span>
                  <p className="text-amber-900 dark:text-amber-200 mt-0.5">
                    {selectedItem.catatan_admin}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
              <Button variant="outline" size="sm" onClick={() => setIsDetailModalOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default BmnPengajuan;
