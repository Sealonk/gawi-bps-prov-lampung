import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Chart from 'react-apexcharts';
import QRCode from 'qrcode';
import {
  BarChart2,
  Laptop,
  Camera,
  Plus,
  Search,
  Download,
  Info,
  Pencil,
  Trash2,
  FileText,
  RefreshCw,
  Layers,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  QrCode,
  UserCheck,
  Printer,
  ShieldCheck,
  Check,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import ActionDropdown from '../../components/ui/ActionDropdown';
import Modal from '../../components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import { BMN_SUPERADMIN_ROLES } from '../../constants/roles';
import {
  getBmnBarangs,
  getBmnBarangSummary,
  getBmnBarang,
  createBmnBarang,
  updateBmnBarang,
  deleteBmnBarang,
  exportBmnBarangs,
  checkBmnClearance,
} from '../../services/bmnService';
import { getSatuanKerja } from '../../services/satuanKerjaService';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

const formatRupiah = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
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

const BmnMonitoring = () => {
  const { user } = useAuth();
  const { mode } = useTheme();
  const { yearOptions } = useFilterTahunOptions();
  const isSuperadmin = user?.role_names?.some((r) => BMN_SUPERADMIN_ROLES.includes(r));

  // Tab: 'tik' | 'non_tik' | 'all'
  const [activeTab, setActiveTab] = useState('tik');
  const [chartView, setChartView] = useState('kategori'); // 'kategori' | 'kondisi' | 'jenis'

  // Data & loading states
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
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
  });

  // Top Filter Panel (persis screenshot 2)
  const [filterSatker, setFilterSatker] = useState('');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const [filterKategori, setFilterKategori] = useState('');

  // Table Filters
  const [search, setSearch] = useState('');
  const [filterKondisi, setFilterKondisi] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Lookups
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  // QR Stiker Modal State (Supporting Physical Labeling)
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [selectedQrItem, setSelectedQrItem] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Asset Clearance Modal State (Supporting Mutasi / Pensiun Pegawai)
  const [isClearanceModalOpen, setIsClearanceModalOpen] = useState(false);
  const [clearanceSearch, setClearanceSearch] = useState('');
  const [clearanceLoading, setClearanceLoading] = useState(false);
  const [clearanceResult, setClearanceResult] = useState(null);

  // Form State
  const initialFormState = {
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
    bast_nomor: '',
    bast_tanggal: '',
    catatan: '',
  };
  const [formData, setFormData] = useState(initialFormState);
  const [bastFile, setBastFile] = useState(null);
  const [fotoBarangFile, setFotoBarangFile] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Fetch Master Satker
  useEffect(() => {
    getSatuanKerja()
      .then((res) => {
        const data = res?.data || res || [];
        setSatuanKerjaList(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
  }, []);

  // Fetch Summary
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

  // Fetch Items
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

  // Handle Tab Switch
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setFilterKategori('');
    setCurrentPage(1);
  };

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setFormData({
      ...initialFormState,
      kategori: activeTab === 'non_tik' ? 'non_tik' : 'tik',
      jenis_bmn: activeTab === 'non_tik' ? 'Camera' : 'Laptop',
      satuan_kerja_kode: filterSatker || '1800',
    });
    setBastFile(null);
    setFotoBarangFile(null);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      kategori: item.kategori || 'tik',
      jenis_bmn: item.jenis_bmn || '',
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      kode_barang: item.kode_barang || '',
      nup: item.nup || '',
      nama_barang: item.nama_barang || '',
      merk: item.merk || '',
      tipe: item.tipe || '',
      kondisi: item.kondisi || 'Baik',
      tanggal_perolehan: item.tanggal_perolehan ? item.tanggal_perolehan.slice(0, 10) : '',
      nilai_perolehan: item.nilai_perolehan || '',
      status_penggunaan: item.status_penggunaan || '',
      no_psp: item.no_psp || '',
      tanggal_psp: item.tanggal_psp ? item.tanggal_psp.slice(0, 10) : '',
      nama_pengguna: item.nama_pengguna || '',
      bast_nomor: item.bast_nomor || '',
      bast_tanggal: item.bast_tanggal ? item.bast_tanggal.slice(0, 10) : '',
      catatan: item.catatan || '',
    });
    setBastFile(null);
    setFotoBarangFile(null);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenDetailModal = async (item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
    try {
      const res = await getBmnBarang(item.id);
      if (res?.data) {
        setSelectedItem(res.data);
      }
    } catch (err) {
      console.error('Failed to refresh BMN detail', err);
    }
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

      if (bastFile) data.append('bast_file', bastFile);
      if (fotoBarangFile) data.append('foto_barang', fotoBarangFile);

      if (editingItem) {
        await updateBmnBarang(editingItem.id, data);
        showAlert.success('Berhasil', 'Data aset BMN berhasil diperbarui');
      } else {
        await createBmnBarang(data);
        showAlert.success('Berhasil', 'Data aset BMN baru berhasil ditambahkan');
      }

      setIsFormModalOpen(false);
      fetchData();
      fetchSummary();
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

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Aset BMN?',
      `Aset "${item.nama_barang}" (NUP: ${item.nup}) akan dihapus secara permanen.`
    );

    if (result.isConfirmed) {
      try {
        await deleteBmnBarang(item.id);
        showAlert.success('Berhasil', 'Data aset BMN berhasil dihapus');
        fetchData();
        fetchSummary();
      } catch (err) {
        showAlert.error('Gagal Menghapus', err?.response?.data?.message || err.message);
      }
    }
  };

  const handleExport = async () => {
    try {
      showAlert.loading('Menyiapkan berkas ekspor...');
      const params = {
        satuan_kerja_kode: filterSatker || undefined,
        kondisi: filterKondisi || undefined,
        tahun: filterTahun || undefined,
      };
      if (activeTab !== 'all') {
        params.kategori = activeTab;
      }
      const res = await exportBmnBarangs(params);
      const dataList = res?.data || [];

      if (!dataList.length) {
        showAlert.warning('Tidak ada data untuk diekspor');
        return;
      }

      const headers = [
        'No',
        'Kategori',
        'Jenis BMN',
        'Kode Satker',
        'Nama Satker',
        'Kode Barang',
        'NUP',
        'Nama Barang',
        'Merk',
        'Tipe',
        'Kondisi',
        'Tanggal Perolehan',
        'Nilai Perolehan',
        'Status Penggunaan',
        'No PSP',
        'Tanggal PSP',
        'Nama Pemegang / Pengguna',
        'No BAST',
        'Tanggal BAST',
      ];

      const rows = dataList.map((item, index) => [
        index + 1,
        item.kategori === 'tik' ? 'Khusus TIK' : 'Non TIK',
        `"${(item.jenis_bmn || '').replace(/"/g, '""')}"`,
        `"${item.satuan_kerja_kode || ''}"`,
        `"${(item.nama_satker || '').replace(/"/g, '""')}"`,
        `"${item.kode_barang || ''}"`,
        `"${item.nup || ''}"`,
        `"${(item.nama_barang || '').replace(/"/g, '""')}"`,
        `"${(item.merk || '').replace(/"/g, '""')}"`,
        `"${(item.tipe || '').replace(/"/g, '""')}"`,
        `"${item.kondisi || ''}"`,
        item.tanggal_perolehan || '',
        item.nilai_perolehan || 0,
        `"${(item.status_penggunaan || '').replace(/"/g, '""')}"`,
        `"${(item.no_psp || '').replace(/"/g, '""')}"`,
        item.tanggal_psp || '',
        `"${(item.nama_pemegang || item.nama_pengguna || '').replace(/"/g, '""')}"`,
        `"${(item.bast_nomor || '').replace(/"/g, '""')}"`,
        item.bast_tanggal || '',
      ]);

      const csvContent =
        'data:text/csv;charset=utf-8,\uFEFF' +
        [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        `BMN_Monitoring_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showAlert.success('Ekspor Selesai', 'Data BMN berhasil diunduh dalam format CSV');
    } catch (err) {
      showAlert.error('Gagal Ekspor', err?.message);
    }
  };

  const handleOpenQrModal = async (item) => {
    setSelectedQrItem(item);
    setIsQrModalOpen(true);
    try {
      const payload = JSON.stringify({
        satker: item.nama_satker || item.satuan_kerja_kode || 'BPS',
        nup: item.nup,
        kode: item.kode_barang,
        barang: item.nama_barang,
        pemegang: item.nama_pengguna || item.nama_pemegang || 'Tersedia di Satker',
      });
      const url = await QRCode.toDataURL(payload, {
        width: 320,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('QR generation error:', err);
    }
  };

  const handlePrintLabel = () => {
    window.print();
  };

  const handleCheckClearance = async (e) => {
    e?.preventDefault();
    if (!clearanceSearch.trim()) {
      showAlert.error('Masukkan NIP atau Nama pegawai terlebih dahulu');
      return;
    }
    setClearanceLoading(true);
    try {
      const res = await checkBmnClearance({ nip: clearanceSearch.trim() });
      setClearanceResult(res.data);
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Data pegawai tidak ditemukan');
      setClearanceResult(null);
    } finally {
      setClearanceLoading(false);
    }
  };

  // Chart Configuration
  const isDark = mode === 'dark';
  const chartConfig = useMemo(() => {
    if (chartView === 'kondisi') {
      return {
        series: [
          {
            name: 'Jumlah Aset',
            data: [
              summary.kondisi_baik || 0,
              summary.kondisi_rusak_ringan || 0,
              summary.kondisi_rusak_berat || 0,
            ],
          },
        ],
        options: {
          chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
          colors: ['#10b981', '#f59e0b', '#ef4444'],
          plotOptions: {
            bar: {
              distributed: true,
              borderRadius: 6,
              columnWidth: '40%',
            },
          },
          xaxis: {
            categories: ['Kondisi Baik', 'Rusak Ringan', 'Rusak Berat'],
            labels: { style: { colors: isDark ? '#94a3b8' : '#64748b', fontSize: '12px' } },
          },
          yaxis: {
            labels: { style: { colors: isDark ? '#94a3b8' : '#64748b' } },
          },
          legend: { show: false },
          tooltip: { theme: isDark ? 'dark' : 'light' },
        },
      };
    }

    if (chartView === 'jenis') {
      const distinctJenis = (summary.jenis_list || []).map((j) => j.jenis_bmn).filter(Boolean);
      const labels = distinctJenis.length ? distinctJenis : ['Laptop', 'Camera', 'Video Conference'];
      const counts = labels.map((l) => items.filter((it) => it.jenis_bmn === l).length || 1);

      return {
        series: [
          {
            name: 'Jumlah Unit',
            data: counts,
          },
        ],
        options: {
          chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
          colors: ['#0284c7', '#0d9488', '#6366f1', '#f59e0b', '#ec4899'],
          plotOptions: {
            bar: {
              distributed: true,
              borderRadius: 6,
              columnWidth: '40%',
            },
          },
          xaxis: {
            categories: labels,
            labels: { style: { colors: isDark ? '#94a3b8' : '#64748b', fontSize: '11px' } },
          },
          yaxis: {
            labels: { style: { colors: isDark ? '#94a3b8' : '#64748b' } },
          },
          legend: { show: false },
          tooltip: { theme: isDark ? 'dark' : 'light' },
        },
      };
    }

    // Default: Kategori bar chart
    return {
      series: [
        {
          name: 'Khusus TIK (Unit)',
          data: [summary.total_tik || 0],
        },
        {
          name: 'Non-TIK (Unit)',
          data: [summary.total_non_tik || 0],
        },
      ],
      options: {
        chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
        colors: ['#3b82f6', '#8b5cf6'],
        plotOptions: {
          bar: {
            horizontal: false,
            columnWidth: '35%',
            borderRadius: 6,
          },
        },
        xaxis: {
          categories: ['Inventaris BMN'],
          labels: { style: { colors: isDark ? '#94a3b8' : '#64748b', fontSize: '12px' } },
        },
        yaxis: {
          labels: { style: { colors: isDark ? '#94a3b8' : '#64748b' } },
        },
        legend: {
          position: 'top',
          labels: { colors: isDark ? '#cbd5e1' : '#475569' },
        },
        tooltip: { theme: isDark ? 'dark' : 'light' },
      },
    };
  }, [chartView, summary, isDark]);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        {/* PageHeader persis Monitoring Arsip di Screenshot 2 */}
        <PageHeader
          icon={<BarChart2 size={22} />}
          title="Monitoring BMN"
          subtitle="Visualisasi dan pemantauan inventaris Barang Milik Negara berdasarkan kategori dan satuan kerja."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'BMN', to: '#' },
            { label: 'Monitoring', to: '/bmn/monitoring' },
          ]}
        />

        {/* Filter Panel persis Screenshot 2 */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Satuan Kerja
                  </label>
                  {summary.meta?.can_filter_satker === false && (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      (Terkunci ke Satker Anda)
                    </span>
                  )}
                </div>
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

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Tahun Perolehan
                </label>
                <Select
                  value={filterTahun}
                  onChange={(e) => {
                    setFilterTahun(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Tahun</option>
                  {(yearOptions || [new Date().getFullYear().toString()]).map((th) => (
                    <option key={th} value={th}>
                      {th}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Kategori BMN
                </label>
                <Select
                  value={filterKategori}
                  onChange={(e) => {
                    setFilterKategori(e.target.value);
                    if (e.target.value) setActiveTab(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Kategori</option>
                  <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
                  <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="primary"
                onClick={() => {
                  fetchData();
                  fetchSummary();
                }}
                className="h-10 px-5 rounded-xl shadow-xs"
              >
                Tampilkan
              </Button>

              <Button
                variant="secondary"
                onClick={() => {
                  setClearanceResult(null);
                  setClearanceSearch('');
                  setIsClearanceModalOpen(true);
                }}
                className="h-10 px-3.5 rounded-xl flex items-center gap-1.5 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200"
                title="Cek Bebas BMN Pegawai (untuk syarat mutasi / pensiun)"
              >
                <UserCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline font-medium text-xs">Cek Bebas BMN</span>
              </Button>

              <ActionDropdown
                label="Aksi"
                items={[
                  {
                    label: 'Ekspor Data CSV',
                    icon: <Download size={14} />,
                    onClick: handleExport,
                  },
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
        </div>

        {/* Device Readiness / Kesiapan Operasional Lapangan (Supporting System) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Siap Pakai (Ready)</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.readiness?.tersedia ?? 0} <span className="text-xs font-normal text-gray-500">Unit</span></p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Laptop size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Pemegang Tetap</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.readiness?.dipakai_tetap ?? 0} <span className="text-xs font-normal text-gray-500">Unit</span></p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <RefreshCw size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Sedang Dipinjam</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.readiness?.sedang_dipinjam ?? 0} <span className="text-xs font-normal text-gray-500">Unit</span></p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Dalam Perbaikan</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.readiness?.dalam_perbaikan ?? 0} <span className="text-xs font-normal text-gray-500">Unit</span></p>
            </div>
          </div>
        </div>

        {/* Visualisasi Grafik Card persis Screenshot 2 */}
        <Card className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-gray-100 dark:border-gray-800 pb-3">
            <div className="flex items-center gap-2">
              <BarChart2 className="size-4 text-primary" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                {chartView === 'kondisi'
                  ? 'Visualisasi Peta Kondisi Fisik BMN'
                  : chartView === 'jenis'
                    ? 'Visualisasi Sebaran Jenis Peralatan BMN'
                    : 'Visualisasi BMN per Kategori (Khusus TIK vs Non-TIK)'}
                {filterTahun ? ` - Tahun ${filterTahun}` : ''}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setChartView('kategori')}
                className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors ${
                  chartView === 'kategori'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-transparent hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Kategori
              </button>
              <button
                type="button"
                onClick={() => setChartView('kondisi')}
                className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors ${
                  chartView === 'kondisi'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-transparent hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Kondisi Fisik
              </button>
              <button
                type="button"
                onClick={() => setChartView('jenis')}
                className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors ${
                  chartView === 'jenis'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-transparent hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Jenis Peralatan
              </button>
            </div>
          </div>

          <div className="h-64 sm:h-72">
            <Chart
              options={chartConfig.options}
              series={chartConfig.series}
              type="bar"
              height="100%"
            />
          </div>
        </Card>

        {/* Executive Analytical Insights (Supporting Analysis & Monitoring) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20 rounded-2xl p-4.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Tingkat Kelaikan Fisik
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                Kondisi Baik
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-gray-900 dark:text-white">
                {Math.round(((summary.kondisi_baik || 0) / (summary.total_barang || 1)) * 100)}%
              </p>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                ({summary.kondisi_baik} dari {summary.total_barang} unit prima)
              </span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-2">
              Persentase aset inventaris dalam kondisi baik dan siap digunakan tanpa kendala teknis.
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent border border-blue-500/20 rounded-2xl p-4.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                Tingkat Utilisasi Aset
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                Operasional
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-gray-900 dark:text-white">
                {Math.round((((summary.readiness?.dipakai_tetap || 0) + (summary.readiness?.sedang_dipinjam || 0)) / (summary.total_barang || 1)) * 100)}%
              </p>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                (Aktif Bertugas / Lapangan)
              </span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-2">
              Rasio aset yang aktif dipegang pegawai atau bertugas di lapangan saat ini.
            </p>
          </div>

          <div className="bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent border border-indigo-500/20 rounded-2xl p-4.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                Nilai Buku Perolehan
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                Investasi
              </span>
            </div>
            <p className="text-xl font-black text-gray-900 dark:text-white truncate">
              {formatRupiah(summary.total_nilai || 0)}
            </p>
            <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-2">
              Akumulasi nilai historis perolehan BMN pada satuan kerja terpilih.
            </p>
          </div>
        </div>

        {/* Card Tabel Data BMN Sesuai 2 Struktur Tabel Permintaan User */}
        <Card className="p-5 space-y-4">
          {/* Segmented Tab Navigation for Kategori */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
            <button
              onClick={() => handleTabChange('tik')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                activeTab === 'tik'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
            >
              <Laptop size={14} />
              <span>1. Khusus TIK (Laptop, Note Book dan External)</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === 'tik' ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                {summary.total_tik}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('non_tik')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                activeTab === 'non_tik'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
            >
              <Camera size={14} />
              <span>2. Non-TIK (Camera dan Video Conference)</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === 'non_tik' ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                {summary.total_non_tik}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('all')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
            >
              <Layers size={14} />
              <span>Semua Data BMN</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                {summary.total_barang}
              </span>
            </button>
          </div>

          {/* Table Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari nama barang, NUP, kode, merk..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="w-40">
                <Select
                  value={filterKondisi}
                  onChange={(e) => {
                    setFilterKondisi(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Kondisi</option>
                  <option value="Baik">Baik</option>
                  <option value="Rusak Ringan">Rusak Ringan</option>
                  <option value="Rusak Berat">Rusak Berat</option>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 shrink-0">
              <span className="font-medium">Total Terfilter:</span>
              <span className="font-bold text-gray-900 dark:text-white px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                {pagination.total} Unit
              </span>
            </div>
          </div>

          {/* Data Table Sesuai Kolom Permintaan & Gambar User */}
          <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">NO</TableHeaderCell>
                  <TableHeaderCell>JENIS BMN</TableHeaderCell>
                  <TableHeaderCell>KODE SATKER</TableHeaderCell>
                  <TableHeaderCell>NAMA SATKER</TableHeaderCell>
                  <TableHeaderCell>KODE BARANG</TableHeaderCell>
                  <TableHeaderCell>NUP</TableHeaderCell>
                  <TableHeaderCell className="min-w-[180px]">NAMA BARANG</TableHeaderCell>
                  <TableHeaderCell>MERK</TableHeaderCell>

                  {/* Khusus TIK Tab ada kolom TIPE */}
                  {activeTab === 'tik' && <TableHeaderCell>TIPE</TableHeaderCell>}

                  <TableHeaderCell className="text-center">KONDISI</TableHeaderCell>
                  <TableHeaderCell>TANGGAL PEROLEHAN</TableHeaderCell>
                  <TableHeaderCell className="text-right">NILAI PEROLEHAN</TableHeaderCell>

                  {/* Non-TIK Tab ada Status Penggunaan, No PSP, Tanggal PSP */}
                  {activeTab === 'non_tik' && (
                    <>
                      <TableHeaderCell>STATUS PENGGUNAAN</TableHeaderCell>
                      <TableHeaderCell>NO PSP</TableHeaderCell>
                      <TableHeaderCell>TANGGAL PSP</TableHeaderCell>
                    </>
                  )}

                  {/* Nama Pengguna (Non-TIK) / Nama Pemegang (Khusus TIK) */}
                  <TableHeaderCell>
                    {activeTab === 'non_tik' ? 'NAMA PENGGUNA' : 'NAMA PEMEGANG'}
                  </TableHeaderCell>

                  <TableHeaderCell className="text-center">BAST</TableHeaderCell>
                  <TableHeaderCell className="text-center">AKSI</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={activeTab === 'non_tik' ? 17 : 15} className="h-36 text-center text-gray-500 dark:text-gray-400">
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

                        {/* Jenis BMN */}
                        <TableCell className="text-xs font-medium text-gray-800 dark:text-gray-200">
                          {item.jenis_bmn}
                        </TableCell>

                        {/* Kode Satker */}
                        <TableCell className="text-xs font-mono text-gray-600 dark:text-gray-300">
                          {item.satuan_kerja_kode || '-'}
                        </TableCell>

                        {/* Nama Satker */}
                        <TableCell className="text-xs text-gray-700 dark:text-gray-300">
                          {item.nama_satker || '-'}
                        </TableCell>

                        {/* Kode Barang */}
                        <TableCell className="text-xs font-mono font-semibold text-primary">
                          {item.kode_barang}
                        </TableCell>

                        {/* NUP */}
                        <TableCell className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200">
                          {item.nup}
                        </TableCell>

                        {/* Nama Barang */}
                        <TableCell className="text-xs font-semibold text-gray-900 dark:text-white">
                          {item.nama_barang}
                        </TableCell>

                        {/* Merk */}
                        <TableCell className="text-xs text-gray-700 dark:text-gray-300">
                          {item.merk || '-'}
                        </TableCell>

                        {/* Tipe (Khusus TIK) */}
                        {activeTab === 'tik' && (
                          <TableCell className="text-xs text-gray-600 dark:text-gray-400">
                            {item.tipe || '-'}
                          </TableCell>
                        )}

                        {/* Kondisi */}
                        <TableCell className="text-center">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              item.kondisi === 'Baik'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : item.kondisi === 'Rusak Ringan'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                            }`}
                          >
                            {item.kondisi}
                          </span>
                        </TableCell>

                        {/* Tanggal Perolehan */}
                        <TableCell className="text-xs text-gray-600 dark:text-gray-400">
                          {formatDateIndo(item.tanggal_perolehan)}
                        </TableCell>

                        {/* Nilai Perolehan */}
                        <TableCell className="text-right text-xs font-semibold text-gray-900 dark:text-white">
                          {formatRupiah(item.nilai_perolehan)}
                        </TableCell>

                        {/* Non-TIK: Status Penggunaan, No PSP, Tanggal PSP */}
                        {activeTab === 'non_tik' && (
                          <>
                            <TableCell className="text-xs text-gray-600 dark:text-gray-400">
                              {item.status_penggunaan || '-'}
                            </TableCell>
                            <TableCell className="text-xs font-mono text-gray-600 dark:text-gray-400">
                              {item.no_psp || '-'}
                            </TableCell>
                            <TableCell className="text-xs text-gray-600 dark:text-gray-400">
                              {formatDateIndo(item.tanggal_psp)}
                            </TableCell>
                          </>
                        )}

                        {/* Nama Pemegang / Pengguna */}
                        <TableCell className="text-xs font-medium text-gray-800 dark:text-gray-200">
                          {item.nama_pemegang || item.nama_pengguna || '-'}
                        </TableCell>

                        {/* BAST */}
                        <TableCell className="text-center">
                          {item.bast_url ? (
                            <a
                              href={item.bast_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium bg-primary/10 px-2 py-0.5 rounded"
                            >
                              <FileText size={12} />
                              <span>Berkas</span>
                            </a>
                          ) : item.bast_nomor ? (
                            <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                              {item.bast_nomor}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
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
                            <button
                              type="button"
                              onClick={() => handleOpenQrModal(item)}
                              title="Cetak Label QR Stiker"
                              className="size-7 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 flex items-center justify-center transition-colors"
                            >
                              <QrCode size={15} />
                            </button>
                            {isSuperadmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(item)}
                                  title="Edit (Superadmin)"
                                  className="size-7 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 flex items-center justify-center transition-colors"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item)}
                                  title="Hapus (Superadmin)"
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

          {/* Footer Pagination persis Screenshot 2 */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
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
      {/* MODAL FORM TAMBAH / EDIT ASET BMN                         */}
      {/* ========================================================= */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => !isSubmitting && setIsFormModalOpen(false)}
        title={editingItem ? 'Edit Data Aset BMN' : 'Tambah Data Aset BMN'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Kategori BMN <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.kategori}
                onChange={(e) => {
                  const newKat = e.target.value;
                  setFormData((prev) => ({
                    ...prev,
                    kategori: newKat,
                    jenis_bmn: newKat === 'tik' ? 'Laptop' : 'Camera',
                  }));
                }}
                className="w-full text-sm rounded-xl"
              >
                <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
                <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Jenis BMN <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.jenis_bmn}
                onChange={(e) => setFormData({ ...formData, jenis_bmn: e.target.value })}
                className="w-full text-sm rounded-xl"
              >
                {formData.kategori === 'tik' ? (
                  <>
                    <option value="Laptop">Laptop</option>
                    <option value="Note Book">Note Book</option>
                    <option value="External">External (HDD / SSD)</option>
                    <option value="PC Workstation">PC Workstation</option>
                    <option value="Server">Server</option>
                    <option value="Lainnya">Lainnya</option>
                  </>
                ) : (
                  <>
                    <option value="Camera">Camera</option>
                    <option value="Video Conference">Video Conference</option>
                    <option value="Audio System">Audio System</option>
                    <option value="Lainnya">Lainnya</option>
                  </>
                )}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Satuan Kerja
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
                Kode Barang <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: 3.10.01.02.001"
                value={formData.kode_barang}
                onChange={(e) => setFormData({ ...formData, kode_barang: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                NUP <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: 0001, 0012"
                value={formData.nup}
                onChange={(e) => setFormData({ ...formData, nup: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nama Barang <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Laptop Lenovo ThinkPad T14 Gen 4"
                value={formData.nama_barang}
                onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Merk
              </label>
              <input
                type="text"
                placeholder="Contoh: Lenovo, Dell, Sony"
                value={formData.merk}
                onChange={(e) => setFormData({ ...formData, merk: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Tipe / Spesifikasi {formData.kategori === 'tik' ? '(Khusus TIK)' : ''}
              </label>
              <input
                type="text"
                placeholder="Contoh: Core i7-1355U / 32GB / 1TB SSD"
                value={formData.tipe}
                onChange={(e) => setFormData({ ...formData, tipe: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Kondisi <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.kondisi}
                onChange={(e) => setFormData({ ...formData, kondisi: e.target.value })}
                className="w-full text-sm rounded-xl"
              >
                <option value="Baik">Baik</option>
                <option value="Rusak Ringan">Rusak Ringan</option>
                <option value="Rusak Berat">Rusak Berat</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Tanggal Perolehan
              </label>
              <input
                type="date"
                value={formData.tanggal_perolehan}
                onChange={(e) => setFormData({ ...formData, tanggal_perolehan: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nilai Perolehan (Rp)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Contoh: 24500000"
                value={formData.nilai_perolehan}
                onChange={(e) => setFormData({ ...formData, nilai_perolehan: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {formData.kategori === 'non_tik' ? 'Nama Pengguna' : 'Nama Pemegang'}
              </label>
              <input
                type="text"
                placeholder="Nama pegawai / pemegang aset"
                value={formData.nama_pengguna}
                onChange={(e) => setFormData({ ...formData, nama_pengguna: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            {/* Khusus Non-TIK */}
            {formData.kategori === 'non_tik' && (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Status Penggunaan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Digunakan Sendiri untuk Operasional Humas"
                    value={formData.status_penggunaan}
                    onChange={(e) => setFormData({ ...formData, status_penggunaan: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    No PSP (Penetapan Status Penggunaan)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: PSP-1800/BMN/2023/004"
                    value={formData.no_psp}
                    onChange={(e) => setFormData({ ...formData, no_psp: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Tanggal PSP
                  </label>
                  <input
                    type="date"
                    value={formData.tanggal_psp}
                    onChange={(e) => setFormData({ ...formData, tanggal_psp: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nomor BAST
              </label>
              <input
                type="text"
                placeholder="Contoh: BAST-BMN/1800/2023/112"
                value={formData.bast_nomor}
                onChange={(e) => setFormData({ ...formData, bast_nomor: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Tanggal BAST
              </label>
              <input
                type="date"
                value={formData.bast_tanggal}
                onChange={(e) => setFormData({ ...formData, bast_tanggal: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Unggah Berkas BAST (PDF / Gambar)
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setBastFile(e.target.files[0] || null)}
                className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Unggah Foto Barang (JPG / PNG)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => setFotoBarangFile(e.target.files[0] || null)}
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
              <span>{editingItem ? 'Simpan Perubahan' : 'Tambah Aset'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL DETAIL ASET BMN                                     */}
      {/* ========================================================= */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Rincian Aset BMN"
        size="lg"
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="flex items-start justify-between border-b pb-3 border-gray-100 dark:border-gray-800">
              <div>
                <span className="text-xs font-bold text-primary">
                  {selectedItem.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'} - {selectedItem.jenis_bmn}
                </span>
                <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                  {selectedItem.nama_barang}
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  Kode Barang: {selectedItem.kode_barang} | NUP: {selectedItem.nup}
                </p>
              </div>

              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                {selectedItem.kondisi}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Satuan Kerja</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  [{selectedItem.satuan_kerja_kode}] {selectedItem.nama_satker}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Merk</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedItem.merk || '-'}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Tipe</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedItem.tipe || '-'}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Tanggal Perolehan</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {formatDateIndo(selectedItem.tanggal_perolehan)}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">Nilai Perolehan</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {formatRupiah(selectedItem.nilai_perolehan)}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">
                  {selectedItem.kategori === 'non_tik' ? 'Nama Pengguna' : 'Nama Pemegang'}
                </span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedItem.nama_pemegang || selectedItem.nama_pengguna || '-'}
                </span>
              </div>

              {selectedItem.kategori === 'non_tik' && (
                <>
                  <div className="col-span-2 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                    <span className="text-gray-400 block font-medium">Status Penggunaan</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {selectedItem.status_penggunaan || '-'}
                    </span>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                    <span className="text-gray-400 block font-medium">No & Tgl PSP</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {selectedItem.no_psp || '-'}
                    </span>
                  </div>
                </>
              )}

              <div className="col-span-2 sm:col-span-3 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
                <span className="text-gray-400 block font-medium">BAST</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-gray-800 dark:text-gray-200">
                    {selectedItem.bast_nomor || 'Belum ada nomor BAST'}
                  </span>
                  {selectedItem.bast_url && (
                    <a
                      href={selectedItem.bast_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 text-xs font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-1.5"
                    >
                      <Download size={13} />
                      <span>Unduh Berkas</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
              <Button variant="outline" size="sm" onClick={() => setIsDetailModalOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cetak Label Stiker QR Code (Supporting Physical Labeling & Anti-Tertukar) */}
      <Modal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title="Label Stiker Fisik BMN (Anti-Tertukar)"
        size="md"
      >
        {selectedQrItem && (
          <div className="space-y-4">
            <style>{`
              @media print {
                body * {
                  visibility: hidden;
                }
                #bmn-sticker-print, #bmn-sticker-print * {
                  visibility: visible;
                }
                #bmn-sticker-print {
                  position: absolute;
                  left: 20px;
                  top: 20px;
                  width: 320px !important;
                  border: 2px solid #000 !important;
                  padding: 10px !important;
                  box-shadow: none !important;
                  background: white !important;
                  color: black !important;
                }
              }
            `}</style>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Cetak label stiker ini dan tempelkan pada bodi perangkat (laptop/kamera) serta adaptor charger untuk identifikasi fisik saat kegiatan survei dan konsinyering.
            </p>

            {/* Label Fisik Print Area */}
            <div
              id="bmn-sticker-print"
              className="border-2 border-dashed border-gray-300 dark:border-gray-600 p-4 rounded-2xl bg-white text-gray-900 shadow-xs max-w-sm mx-auto"
            >
              <div className="border-b-2 border-gray-900 pb-2 mb-2 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black tracking-widest text-gray-500 uppercase">BADAN PUSAT STATISTIK</p>
                  <p className="text-xs font-bold text-gray-900 leading-tight">
                    {selectedQrItem.satuan_kerja?.nama || (selectedQrItem.satuan_kerja_kode ? `BPS Satker ${selectedQrItem.satuan_kerja_kode}` : 'BPS PROVINSI LAMPUNG')}
                  </p>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-900 text-white uppercase">
                  {selectedQrItem.kategori === 'tik' ? 'BMN TIK' : 'BMN NON-TIK'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {qrDataUrl ? (
                  <div className="p-1 border border-gray-300 rounded-lg bg-white shrink-0">
                    <img src={qrDataUrl} alt="QR Code BMN" className="size-24 object-contain" />
                  </div>
                ) : (
                  <div className="size-24 bg-gray-100 flex items-center justify-center text-xs text-gray-400">
                    Membuat QR...
                  </div>
                )}

                <div className="text-left space-y-1 flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate" title={selectedQrItem.nama_barang}>
                    {selectedQrItem.nama_barang}
                  </p>
                  <p className="text-[11px] text-gray-600 truncate">
                    {selectedQrItem.merk} {selectedQrItem.tipe ? `(${selectedQrItem.tipe})` : ''}
                  </p>
                  <div className="pt-1 text-[11px] font-mono leading-tight text-gray-800">
                    <p><span className="font-semibold text-gray-500">NUP :</span> <span className="font-bold text-gray-900">{selectedQrItem.nup}</span></p>
                    <p><span className="font-semibold text-gray-500">KODE:</span> {selectedQrItem.kode_barang}</p>
                  </div>
                  <p className="text-[10px] text-gray-600 truncate pt-0.5 border-t border-gray-200 mt-1">
                    <span className="font-semibold">Pemegang:</span> {selectedQrItem.nama_pengguna || selectedQrItem.nama_pemegang || 'Tersedia di Gudang/Satker'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-800">
              <span className="text-[11px] text-gray-400">
                Ukuran cetak standar label aset: 70mm x 35mm
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setIsQrModalOpen(false)}>
                  Tutup
                </Button>
                <Button variant="primary" size="sm" onClick={handlePrintLabel} className="flex items-center gap-1.5">
                  <Printer size={14} />
                  <span>Cetak Stiker</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Asset Clearance / Cek Bebas BMN Pegawai */}
      <Modal
        isOpen={isClearanceModalOpen}
        onClose={() => setIsClearanceModalOpen(false)}
        title="Asset Clearance — Cek Bebas Tanggungan BMN Pegawai"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Periksa tanggungan BMN pegawai sebelum proses mutasi, alih tugas antar-satker, tugas belajar, atau purna bakti/pensiun.
          </p>

          <form onSubmit={handleCheckClearance} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
              <input
                type="text"
                placeholder="Masukkan NIP Baru (18 digit) atau Nama Pegawai..."
                value={clearanceSearch}
                onChange={(e) => setClearanceSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <Button variant="primary" type="submit" loading={clearanceLoading} className="px-5 rounded-xl">
              Cek Status
            </Button>
          </form>

          {clearanceResult && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Pegawai Header Banner */}
              <div className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    {clearanceResult.pegawai?.nama_lengkap || clearanceSearch}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    NIP: {clearanceResult.pegawai?.nip_baru || '-'} • Satker: {clearanceResult.pegawai?.satuan_kerja?.nama || (clearanceResult.pegawai?.satuan_kerja_kode ? `[${clearanceResult.pegawai?.satuan_kerja_kode}]` : '-')}
                  </p>
                </div>

                <div>
                  {clearanceResult.is_clear ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      <ShieldCheck size={16} />
                      BEBAS TANGGUNGAN BMN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      <AlertTriangle size={16} />
                      MEMILIKI TANGGUNGAN ({clearanceResult.total_tanggungan} ASET)
                    </span>
                  )}
                </div>
              </div>

              {clearanceResult.is_clear ? (
                <div className="p-6 text-center rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                  <div className="size-12 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center mb-2">
                    <Check size={24} />
                  </div>
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    Aset Nihil / Bersih
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 max-w-md mx-auto">
                    Pegawai tidak memiliki pinjaman aktif maupun pemegang tetap BMN dinas. Layak diterbitkan surat bebas tanggungan aset.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {clearanceResult.barang_tetap?.length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                        BMN Pemegang Tetap (BAST):
                      </h5>
                      <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300 font-semibold">
                            <tr>
                              <th className="p-2.5">Nama Barang</th>
                              <th className="p-2.5">NUP</th>
                              <th className="p-2.5">Kondisi</th>
                              <th className="p-2.5">No BAST</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {clearanceResult.barang_tetap.map((b) => (
                              <tr key={b.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                <td className="p-2.5 font-medium">{b.nama_barang} ({b.merk})</td>
                                <td className="p-2.5 font-mono">{b.nup}</td>
                                <td className="p-2.5">{b.kondisi}</td>
                                <td className="p-2.5 font-mono text-gray-500">{b.bast_nomor || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {clearanceResult.peminjaman_aktif?.length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                        Peminjaman Aktif Belum Selesai:
                      </h5>
                      <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300 font-semibold">
                            <tr>
                              <th className="p-2.5">No Pengajuan</th>
                              <th className="p-2.5">Nama Barang</th>
                              <th className="p-2.5">Keperluan</th>
                              <th className="p-2.5">Batas Pengembalian</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {clearanceResult.peminjaman_aktif.map((p) => (
                              <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                <td className="p-2.5 font-mono font-semibold text-primary">{p.nomor_pengajuan}</td>
                                <td className="p-2.5 font-medium">{p.nama_barang}</td>
                                <td className="p-2.5 text-gray-600 dark:text-gray-400">{p.keperluan}</td>
                                <td className="p-2.5 font-medium text-amber-600">{p.tanggal_selesai ? formatDateIndo(p.tanggal_selesai) : 'Fleksibel'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" size="sm" onClick={() => setIsClearanceModalOpen(false)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default BmnMonitoring;
