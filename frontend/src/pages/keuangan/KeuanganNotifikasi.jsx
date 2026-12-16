import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bell,
  Search,
  Download,
  Upload,
  Send,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  AlertCircle,
  FileSpreadsheet,
  Check,
  Settings,
  Key,
  Eye,
  EyeOff,
  Loader2,
  Info,
  XCircle,
  FileText,
  UserCheck,
  Lock,
  Sparkles,
  Tags,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES, KEUANGAN_NOTIFIKASI_ACTION_ROLES } from '../../constants/roles';
import {
  getKeuanganNotifikasis,
  getKeuanganNotifikasiSummary,
  downloadKeuanganNotifikasiTemplate,
  importKeuanganNotifikasi,
  sendKeuanganNotifikasi,
  sendBatchKeuanganNotifikasi,
  deleteKeuanganNotifikasi,
  deleteBatchKeuanganNotifikasi,
  getSadewaConfig,
  saveSadewaConfig,
  formatPhoneForWhatsApp,
  sendSadewaWhatsAppMessage,
  getKeuanganTemplatePesan,
  updateKeuanganTemplatePesan,
  syncKeuanganContacts,
  getKeuanganKategoris,
} from '../../services/keuanganService';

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

const formatDateTimeIndo = (dateTimeStr) => {
  if (!dateTimeStr) return '-';
  try {
    const d = new Date(dateTimeStr);
    return isNaN(d.getTime())
      ? dateTimeStr
      : d.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
  } catch {
    return dateTimeStr;
  }
};

const KeuanganNotifikasi = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  // Periksa Role Pengguna
  const userRoles = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean)
    : [];

  const isSuperAdmin =
    userRoles.some((r) => typeof r === 'string' && r.endsWith(ROLES.SUPERADMIN)) ||
    userRoles.includes(ROLES.SUPER_ADMIN_LABEL);
  const isAdmin = userRoles.some((r) => typeof r === 'string' && r.endsWith(`-${ROLES.ADMIN}`));

  // Role keuangan-supervisor: hanya read-only, TIDAK BISA mengubah format template pesan
  const isKeuanganSupervisor =
    userRoles.includes(ROLES.KEUANGAN_SUPERVISOR) ||
    (userRoles.some((r) => r.endsWith('-supervisor')) && !isSuperAdmin && !isAdmin);

  // Role yang berhak mengubah format template:
  // - keuangan-operator-notifikasi
  // - keuangan-superadmin
  // - keuangan-admin
  // - superadmin / admin / perjadin-operator-keuangan
  const canEditTemplate =
    !isKeuanganSupervisor &&
    (isSuperAdmin ||
      isAdmin ||
      userRoles.some((r) => KEUANGAN_NOTIFIKASI_ACTION_ROLES.includes(r)));

  // Data & Loading States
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
    pending: 0,
    terkirim: 0,
    gagal: 0,
    total_nominal: 0,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState(''); // '' | 'pending' | 'terkirim' | 'gagal'
  const [filterKategori, setFilterKategori] = useState('');
  const [filterPeriode, setFilterPeriode] = useState('');
  const [kategoris, setKategoris] = useState([]);
  const [perPage, setPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Checkbox Selection State (Select All & Per-Row)
  const [selectedIds, setSelectedIds] = useState([]);

  // Preview Message Modal State
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Sadewa WhatsApp Gateway Config State
  const [sadewaConfig, setSadewaConfigState] = useState(getSadewaConfig());
  const [isSadewaModalOpen, setIsSadewaModalOpen] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState('');
  const [tempApiKey, setTempApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);

  // Template Pesan Modal State
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateText, setTemplateText] = useState('');
  const [defaultTemplateText, setDefaultTemplateText] = useState('');
  const [templatePlaceholders, setTemplatePlaceholders] = useState([]);
  const [updatePendingWithNewTemplate, setUpdatePendingWithNewTemplate] = useState(true);
  const [templateSaving, setTemplateSaving] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);

  // Batch Sending Progress Modal State
  const [isBatchProgressModalOpen, setIsBatchProgressModalOpen] = useState(false);
  const [batchProgress, setBatchProgress] = useState({
    total: 0,
    current: 0,
    successCount: 0,
    failCount: 0,
    isComplete: false,
    currentRecipient: '',
    logs: [],
  });
  const isCancellingBatchRef = useRef(false);

  // Log Detail Modal State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logModalData, setLogModalData] = useState(null);

  // Fetch Summary Metrics
  const fetchSummary = useCallback(async () => {
    try {
      const res = await getKeuanganNotifikasiSummary({
        kategori_id: filterKategori || undefined,
        periode: filterPeriode || undefined,
      });
      if (res?.data) {
        setSummary(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch summary:', err);
    }
  }, [filterKategori, filterPeriode]);

  // Fetch Categories for filter
  useEffect(() => {
    getKeuanganKategoris()
      .then((res) => setKategoris(Array.isArray(res?.data) ? res.data : []))
      .catch((err) => {
        console.error('Failed to fetch kategoris:', err);
        setKategoris([]);
      });
  }, []);

  // Fetch Items
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        per_page: perPage,
        search: search.trim() || undefined,
        status: filterStatus || undefined,
        kategori_id: filterKategori || undefined,
        periode: filterPeriode || undefined,
      };

      const res = await getKeuanganNotifikasis(params);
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
      console.error('Failed to fetch notifikasi items:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, perPage, search, filterStatus, filterKategori, filterPeriode]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  // Handle Select All / Toggle Checkbox
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allCurrentIds = items.map((item) => item.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allCurrentIds])));
    } else {
      const currentIds = new Set(items.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !currentIds.has(id)));
    }
  };

  const handleToggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isAllCurrentSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));
  const isSomeCurrentSelected =
    items.some((item) => selectedIds.includes(item.id)) && !isAllCurrentSelected;

  // Open Sadewa Config Modal
  const handleOpenSadewaModal = () => {
    const current = getSadewaConfig();
    setTempApiUrl(current.apiUrl);
    setTempApiKey(current.apiKey);
    setShowApiKey(false);
    setIsSadewaModalOpen(true);
  };

  // Save Sadewa Config
  const handleSaveSadewaConfig = () => {
    saveSadewaConfig({
      apiUrl: tempApiUrl.trim(),
      apiKey: tempApiKey.trim(),
    });
    const updated = getSadewaConfig();
    setSadewaConfigState(updated);
    setIsSadewaModalOpen(false);
    showAlert.success('Pengaturan API WhatsApp Sadewa berhasil disimpan!');
  };

  // Test Connection to Sadewa WhatsApp API
  const handleTestSadewaConnection = async () => {
    if (!tempApiKey.trim()) {
      showAlert.warning('Masukkan API Key / Token terlebih dahulu untuk menguji koneksi.');
      return;
    }

    setTestingConnection(true);
    try {
      const targetUrl = (tempApiUrl || 'https://sadewa.statapps.dev/api/v1/send-message').trim();
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${tempApiKey.trim()}`,
          'x-api-key': tempApiKey.trim(),
        },
        body: JSON.stringify({
          phone: '6280000000000',
          number: '6280000000000',
          message: 'Tes koneksi API Sadewa GAWI BPS',
        }),
      });

      const json = await response.json().catch(() => null);

      if (response.status === 401) {
        showAlert.error('API Key / Token tidak valid atau sudah kedaluwarsa.');
      } else if (response.ok || (json && json.success !== false)) {
        showAlert.success('Koneksi ke API Sadewa WhatsApp berhasil terhubung!');
      } else {
        showAlert.info({
          title: 'Respon API Sadewa',
          text: json?.error || json?.message || `Status: HTTP ${response.status}`,
        });
      }
    } catch (err) {
      console.error('Test connection error:', err);
      showAlert.error(`Gagal menghubungkan ke API Sadewa: ${err.message}`);
    } finally {
      setTestingConnection(false);
    }
  };

  // ========================================================
  // PENGATURAN TEMPLATE PESAN NOTIFIKASI
  // ========================================================

  const handleOpenTemplateModal = async () => {
    setTemplateLoading(true);
    setIsTemplateModalOpen(true);
    try {
      const res = await getKeuanganTemplatePesan();
      if (res?.data) {
        setTemplateText(res.data.template || '');
        setDefaultTemplateText(res.data.default_template || '');
        setTemplatePlaceholders(res.data.placeholders || []);
      }
    } catch (err) {
      console.error('Failed to load template:', err);
      showAlert.error('Gagal memuat template pesan.');
    } finally {
      setTemplateLoading(false);
    }
  };

  const handleInsertPlaceholder = (tag) => {
    if (!canEditTemplate) return;
    const textarea = textareaRef.current;
    if (!textarea) {
      setTemplateText((prev) => prev + ' ' + tag);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = templateText.substring(0, start);
    const after = templateText.substring(end, templateText.length);
    const newText = before + tag + after;

    setTemplateText(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 50);
  };

  const handleSaveTemplate = async () => {
    if (!canEditTemplate) {
      showAlert.warning('Peran Anda (keuangan-supervisor) tidak diizinkan mengubah format template pesan.');
      return;
    }

    if (!templateText.trim()) {
      showAlert.warning('Template pesan tidak boleh kosong.');
      return;
    }

    setTemplateSaving(true);
    try {
      const res = await updateKeuanganTemplatePesan({
        template: templateText.trim(),
        update_pending: updatePendingWithNewTemplate,
      });

      showAlert.success(res?.message || 'Format template pesan notifikasi berhasil disimpan!');
      setIsTemplateModalOpen(false);
      fetchData();
      fetchSummary();
    } catch (err) {
      console.error('Failed to save template:', err);
      showAlert.error(err?.response?.data?.message || 'Gagal menyimpan format template pesan.');
    } finally {
      setTemplateSaving(false);
    }
  };

  // Live Rendering Helper untuk Preview Template
  const renderTemplatePreview = (tpl) => {
    if (!tpl) return '';
    return tpl
      .replaceAll('{nama}', 'Ahmad Fauzi, S.Stat.')
      .replaceAll('{nama_penerima}', 'Ahmad Fauzi, S.Stat.')
      .replaceAll('{nip}', '199001012014031001')
      .replaceAll('{nip_nik}', '199001012014031001')
      .replaceAll('{kategori}', 'Gaji')
      .replaceAll('{periode}', 'Oktober 2026')
      .replaceAll('{nominal}', 'Rp 1.850.000')
      .replaceAll('{rincian}', '• Gaji: Rp 3.200.000\n• Tunjangan Kinerja (TK): Rp 2.450.000\n• Potongan: -Rp 250.000')
      .replaceAll('{daftar_pendapatan}', '• Gaji: Rp 3.200.000\n• Tunjangan Kinerja (TK): Rp 2.450.000')
      .replaceAll('{daftar_potongan}', '• Potongan: Rp 250.000')
      .replaceAll('{total_pendapatan}', 'Rp 5.650.000')
      .replaceAll('{total_potongan}', 'Rp 250.000')
      .replaceAll('{total_bersih}', 'Rp 5.400.000')
      .replaceAll('{perihal}', 'Honor Pengolahan Survei Angkatan Kerja Nasional (Sakernas) 2026')
      .replaceAll('{bank}', 'BRI')
      .replaceAll('{nama_bank}', 'BRI')
      .replaceAll('{rekening}', '1234-01-000567-50-8')
      .replaceAll('{no_rekening}', '1234-01-000567-50-8')
      .replaceAll('{tanggal}', '16/11/2026')
      .replaceAll('{tanggal_transfer}', '16/11/2026')
      .replaceAll('{keterangan}', 'ℹ️ *Keterangan:* Sudah ditransfer via CMS BRI.');
  };

  // Sinkronisasi Nomor HP dari Master Pegawai & Mitra
  const handleSyncContacts = async () => {
    try {
      showAlert.loading('Sedang mencocokkan nomor HP dengan database Pegawai & Mitra...');
      const res = await syncKeuanganContacts();
      showAlert.success(res?.message || 'Sinkronisasi nomor HP selesai!');
      fetchData();
      fetchSummary();
    } catch (err) {
      console.error('Sync contacts error:', err);
      showAlert.error(err?.response?.data?.message || 'Gagal menyinkronkan nomor HP.');
    }
  };

  // Handle Download Excel Template
  const handleDownloadTemplate = async () => {
    try {
      showAlert.loading('Sedang menyiapkan template Excel...');
      const response = await downloadKeuanganNotifikasiTemplate();
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Template_Import_Notifikasi_Keuangan.xlsx');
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

  // Handle Upload / Import Excel File
  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      showAlert.loading('Sedang mengimpor data & mencocokkan nomor HP Pegawai/Mitra...');
      const res = await importKeuanganNotifikasi(file);
      showAlert.success(res.message || 'Import data notifikasi berhasil!');
      fetchData();
      fetchSummary();
      setSelectedIds([]);
    } catch (err) {
      console.error('Import error:', err);
      const errors = err?.response?.data?.errors;
      if (Array.isArray(errors) && errors.length > 0) {
        showAlert.error({
          title: 'Gagal Import Data',
          text:
            errors.slice(0, 3).join('\n') +
            (errors.length > 3 ? `\n...dan ${errors.length - 3} kesalahan lainnya` : ''),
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

  // ========================================================
  // PENGIRIMAN NOTIFIKASI VIA WHATSAPP SADEWA DARI FRONTEND
  // ========================================================

  // Kirim Notifikasi Tunggal (Per Baris) langsung dari Frontend
  const handleSendSingle = async (item) => {
    if (!item.no_hp) {
      showAlert.warning({
        title: 'Nomor HP Kosong',
        text: `Nomor HP/WA untuk ${item.nama_penerima} belum tersedia. Silakan gunakan menu "Sinkronkan Nomor HP" atau isi nomor HP penerima terlebih dahulu.`,
      });
      return;
    }

    const currentConfig = getSadewaConfig();
    if (!currentConfig.apiKey) {
      const confirmSetup = await showAlert.confirm(
        'API Key Belum Diisi',
        'API Key WhatsApp Sadewa belum dikonfigurasi di browser Anda. Buka pengaturan sekarang?',
        'Buka Pengaturan'
      );
      if (confirmSetup.isConfirmed) {
        handleOpenSadewaModal();
      }
      return;
    }

    const formattedPhone = formatPhoneForWhatsApp(item.no_hp);
    const result = await showAlert.confirm(
      'Kirim Notifikasi WhatsApp?',
      `Kirim notifikasi pembayaran via WhatsApp Sadewa kepada:\n\n• Penerima: ${item.nama_penerima}\n• Nomor: ${formattedPhone} (${item.no_hp})\n• Nominal: ${formatRupiah(item.nominal)}`,
      'Ya, Kirim Sekarang'
    );

    if (result.isConfirmed) {
      try {
        showAlert.loading(`Mengirim pesan WhatsApp ke ${item.nama_penerima}...`);

        // 1. Eksekusi pengiriman LANGSUNG dari FRONTEND ke API Sadewa
        const sadewaRes = await sendSadewaWhatsAppMessage({
          phone: item.no_hp,
          message: item.pesan_notifikasi,
          apiUrl: currentConfig.apiUrl,
          apiKey: currentConfig.apiKey,
        });

        // 2. Tandai status terkirim di backend sistem
        await sendKeuanganNotifikasi(item.id, {
          status: 'terkirim',
          response_log: JSON.stringify(sadewaRes),
        });

        showAlert.success(`Pesan WhatsApp berhasil dikirim kepada ${item.nama_penerima}!`);
        fetchData();
        fetchSummary();
      } catch (err) {
        console.error('Send WhatsApp error:', err);

        try {
          await sendKeuanganNotifikasi(item.id, {
            status: 'gagal',
            response_log: err.message,
          });
        } catch (_) {}

        showAlert.error({
          title: 'Gagal Kirim WhatsApp',
          text: err.message || 'Terjadi kesalahan saat menghubungi API Sadewa.',
        });

        fetchData();
        fetchSummary();
      }
    }
  };

  // Kirim Notifikasi Massal (Batch / Terpilih) langsung dari Frontend dengan Modal Progress
  const handleSendBatch = async () => {
    if (selectedIds.length === 0) {
      showAlert.warning('Pilih minimal satu data notifikasi terlebih dahulu.');
      return;
    }

    const currentConfig = getSadewaConfig();
    if (!currentConfig.apiKey) {
      const confirmSetup = await showAlert.confirm(
        'API Key Belum Diisi',
        'API Key WhatsApp Sadewa belum dikonfigurasi. Buka pengaturan sekarang?',
        'Buka Pengaturan'
      );
      if (confirmSetup.isConfirmed) {
        handleOpenSadewaModal();
      }
      return;
    }

    const result = await showAlert.confirm(
      'Kirim Notifikasi Massal?',
      `Kirim notifikasi WhatsApp Sadewa langsung dari browser ke ${selectedIds.length} penerima terpilih?`,
      `Kirim (${selectedIds.length}) Pesan`
    );

    if (!result.isConfirmed) return;

    const selectedItems = items.filter((it) => selectedIds.includes(it.id));
    if (selectedItems.length === 0) {
      showAlert.warning('Data terpilih tidak ditemukan di halaman saat ini.');
      return;
    }

    isCancellingBatchRef.current = false;
    setBatchProgress({
      total: selectedItems.length,
      current: 0,
      successCount: 0,
      failCount: 0,
      isComplete: false,
      currentRecipient: '',
      logs: [],
    });
    setIsBatchProgressModalOpen(true);

    const batchResults = [];
    let success = 0;
    let failed = 0;

    for (let i = 0; i < selectedItems.length; i++) {
      if (isCancellingBatchRef.current) break;

      const item = selectedItems[i];
      setBatchProgress((prev) => ({
        ...prev,
        current: i + 1,
        currentRecipient: `${item.nama_penerima} (${item.no_hp || 'No HP Kosong'})`,
      }));

      // Lewati jika nomor HP kosong
      if (!item.no_hp) {
        failed++;
        const logEntry = {
          id: item.id,
          nama: item.nama_penerima,
          phone: '-',
          status: 'failed',
          message: 'Nomor HP tidak tersedia',
        };

        batchResults.push({
          id: item.id,
          status: 'gagal',
          response_log: 'Nomor HP tidak tersedia di data pegawai/mitra',
        });

        setBatchProgress((prev) => ({
          ...prev,
          failCount: failed,
          logs: [logEntry, ...prev.logs],
        }));
        continue;
      }

      try {
        const res = await sendSadewaWhatsAppMessage({
          phone: item.no_hp,
          message: item.pesan_notifikasi,
          apiUrl: currentConfig.apiUrl,
          apiKey: currentConfig.apiKey,
        });

        success++;
        const logEntry = {
          id: item.id,
          nama: item.nama_penerima,
          phone: item.no_hp,
          status: 'success',
          message: 'Berhasil dikirim',
        };

        batchResults.push({
          id: item.id,
          status: 'terkirim',
          response_log: JSON.stringify(res),
        });

        setBatchProgress((prev) => ({
          ...prev,
          successCount: success,
          logs: [logEntry, ...prev.logs],
        }));
      } catch (err) {
        console.error(`Batch send item ${item.id} error:`, err);
        failed++;
        const logEntry = {
          id: item.id,
          nama: item.nama_penerima,
          phone: item.no_hp,
          status: 'failed',
          message: err.message || 'Gagal mengirim',
        };

        batchResults.push({
          id: item.id,
          status: 'gagal',
          response_log: err.message,
        });

        setBatchProgress((prev) => ({
          ...prev,
          failCount: failed,
          logs: [logEntry, ...prev.logs],
        }));
      }

      if (i < selectedItems.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }

    try {
      if (batchResults.length > 0) {
        await sendBatchKeuanganNotifikasi({ results: batchResults });
      }
    } catch (e) {
      console.error('Failed to update batch results in backend:', e);
    }

    setBatchProgress((prev) => ({
      ...prev,
      isComplete: true,
      currentRecipient: isCancellingBatchRef.current
        ? 'Pengiriman dihentikan oleh pengguna'
        : 'Semua proses pengiriman telah selesai!',
    }));

    fetchData();
    fetchSummary();
  };

  // Hapus Baris Tunggal
  const handleDeleteSingle = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Data?',
      `Hapus data notifikasi pembayaran untuk ${item.nama_penerima}?`
    );

    if (result.isConfirmed) {
      try {
        await deleteKeuanganNotifikasi(item.id);
        showAlert.success('Berhasil dihapus');
        setSelectedIds((prev) => prev.filter((id) => id !== item.id));
        fetchData();
        fetchSummary();
      } catch (err) {
        showAlert.error(err?.response?.data?.message || 'Gagal menghapus data');
      }
    }
  };

  // Hapus Data Terpilih
  const handleDeleteBatch = async () => {
    if (selectedIds.length === 0) return;

    const result = await showAlert.confirm(
      'Hapus Data Terpilih?',
      `Hapus permanen ${selectedIds.length} baris data yang dicentang?`
    );

    if (result.isConfirmed) {
      try {
        await deleteBatchKeuanganNotifikasi(selectedIds);
        showAlert.success(`${selectedIds.length} data berhasil dihapus`);
        setSelectedIds([]);
        fetchData();
        fetchSummary();
      } catch (err) {
        showAlert.error(err?.response?.data?.message || 'Gagal menghapus data terpilih');
      }
    }
  };

  // Buka Modal Preview Pesan
  const handleOpenPreview = (item) => {
    setSelectedItem(item);
    setIsPreviewModalOpen(true);
  };

  // Buka Modal Log Detail
  const handleOpenLogModal = (item) => {
    setLogModalData(item);
    setIsLogModalOpen(true);
  };

  return (
    <Layout>
      <PageLoading visible={loading} />

      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          icon={<Bell size={22} />}
          title="Notifikasi Keuangan"
          subtitle="Kirim notifikasi bukti pembayaran dan pencairan dana via WhatsApp (Sadewa Gateway) langsung dari frontend."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Keuangan', to: '#' },
            { label: 'Notifikasi', to: '/keuangan/notifikasi' },
          ]}
        />

        {/* 4 Kartu Metrik Ringkasan Keuangan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Data
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">
                {summary.total} <span className="text-xs font-normal text-gray-500">Penerima</span>
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Belum Terkirim
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">
                {summary.pending} <span className="text-xs font-normal text-gray-500">Antrean</span>
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Sudah Terkirim
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">
                {summary.terkirim} <span className="text-xs font-normal text-gray-500">Selesai</span>
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Send size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Nominal
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white mt-0.5 truncate" title={formatRupiah(summary.total_nominal)}>
                {formatRupiah(summary.total_nominal)}
              </p>
            </div>
          </div>
        </div>

        {/* Main Card */}
        <Card className="p-5 space-y-4">
          {/* Segmented Pill Tabs for Status */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
            {[
              { id: '', label: 'Semua Status', count: summary.total },
              { id: 'pending', label: 'Belum Terkirim', count: summary.pending },
              { id: 'terkirim', label: 'Sudah Terkirim', count: summary.terkirim },
              { id: 'gagal', label: 'Gagal Kirim', count: summary.gagal },
            ].map((tab) => {
              const isActive = filterStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setFilterStatus(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter Toolbar & Actions */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search Bar */}
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari penerima, perihal, NIP, no HP, rekening..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {/* Filter Kategori */}
              <select
                value={filterKategori}
                onChange={(e) => {
                  setFilterKategori(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Semua Kategori</option>
                {kategoris.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>

              {/* Filter Periode */}
              <input
                type="month"
                value={filterPeriode}
                onChange={(e) => {
                  setFilterPeriode(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                title="Filter periode"
              />

              {/* Status Bar Terpilih jika ada checkbox yang aktif */}
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl animate-in fade-in duration-150">
                  <Check size={14} className="text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {selectedIds.length} data terpilih
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] underline text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 ml-1"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>

            {/* Tombol Aksi Kanan */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Tombol Kategori */}
              <Button
                variant="outline"
                onClick={() => navigate('/keuangan/kategori')}
                className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-semibold"
                title="Kelola kategori dan template pesan"
              >
                <Tags size={15} className="text-indigo-600 dark:text-indigo-400" />
                <span>Kategori</span>
              </Button>

              {/* Tombol Blast */}
              <Button
                variant="primary"
                onClick={() => navigate('/keuangan/blast')}
                className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-semibold"
                title="Susun penerima dan blast WhatsApp"
              >
                <Zap size={15} />
                <span>Blast</span>
              </Button>

              {/* Tombol Format Template */}
              <Button
                variant="outline"
                onClick={handleOpenTemplateModal}
                className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-semibold"
                title="Atur format pesan notifikasi WhatsApp"
              >
                <FileText size={15} className="text-blue-600 dark:text-blue-400" />
                <span>Format Template</span>
              </Button>

              {/* Tombol Pengaturan WhatsApp Sadewa */}
              <Button
                variant="outline"
                onClick={handleOpenSadewaModal}
                className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-semibold"
                title="Konfigurasi API WhatsApp Sadewa"
              >
                <Settings size={15} className="text-emerald-600 dark:text-emerald-400" />
                <span>Gateway WA</span>
                {sadewaConfig.apiKey ? (
                  <span className="size-2 rounded-full bg-emerald-500" title="API Key Aktif" />
                ) : (
                  <span className="size-2 rounded-full bg-amber-400" title="API Key Belum Diisi" />
                )}
              </Button>

              {/* Hidden file input for Excel upload */}
              <input
                type="file"
                ref={fileInputRef}
                accept=".xlsx,.xls,.csv"
                onChange={handleImportFile}
                className="hidden"
              />

              {/* Tombol Kirim Massal (Tampil saat ada checkbox aktif) */}
              {selectedIds.length > 0 && (
                <Button
                  variant="primary"
                  onClick={handleSendBatch}
                  className="flex items-center gap-1.5 h-10 px-4 rounded-xl shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white animate-in zoom-in-95 duration-150"
                >
                  <Send size={15} />
                  <span>Kirim Notifikasi ({selectedIds.length})</span>
                </Button>
              )}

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
                  {
                    label: 'Sinkronkan No HP Pegawai & Mitra',
                    icon: <UserCheck size={14} className="text-emerald-600" />,
                    onClick: handleSyncContacts,
                  },
                  {
                    label: 'Format Template Pesan',
                    icon: <FileText size={14} className="text-blue-600" />,
                    onClick: handleOpenTemplateModal,
                  },
                  ...(selectedIds.length > 0
                    ? [
                        { divider: true },
                        {
                          label: `Hapus (${selectedIds.length}) Terpilih`,
                          icon: <Trash2 size={14} className="text-red-500" />,
                          onClick: handleDeleteBatch,
                        },
                      ]
                    : []),
                  { divider: true },
                  {
                    label: 'Pengaturan WhatsApp Sadewa',
                    icon: <Key size={14} className="text-emerald-600" />,
                    onClick: handleOpenSadewaModal,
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

          {/* Table Data Notifikasi Keuangan */}
          <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
            <Table>
              <TableHead>
                <TableRow>
                  {/* Checkbox Select All */}
                  <TableHeaderCell className="w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllCurrentSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeCurrentSelected;
                      }}
                      onChange={handleSelectAll}
                      className="size-4 rounded text-primary focus:ring-primary/20 border-gray-300 dark:border-gray-600 cursor-pointer"
                      title="Pilih Semua di Halaman Ini"
                    />
                  </TableHeaderCell>
                  <TableHeaderCell className="w-12 text-center">NO</TableHeaderCell>
                  <TableHeaderCell>PENERIMA & REKENING</TableHeaderCell>
                  <TableHeaderCell>KONTAK (HP / WA)</TableHeaderCell>
                  <TableHeaderCell>PERIHAL PEMBAYARAN</TableHeaderCell>
                  <TableHeaderCell className="text-right">NOMINAL</TableHeaderCell>
                  <TableHeaderCell className="text-center">TGL TRANSFER</TableHeaderCell>
                  <TableHeaderCell className="text-center">STATUS</TableHeaderCell>
                  <TableHeaderCell className="text-center w-28">AKSI</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-44 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileSpreadsheet className="size-8 text-gray-300 dark:text-gray-600" />
                        <p className="font-medium text-sm">Belum ada data notifikasi keuangan</p>
                        <p className="text-xs text-gray-400">
                          Gunakan menu <strong>Aksi Lainnya &gt; Unduh Template Excel</strong> lalu impor data pembayaran Anda.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, index) => {
                    const rowNumber = (pagination.currentPage - 1) * pagination.perPage + index + 1;
                    const isSelected = selectedIds.includes(item.id);

                    return (
                      <TableRow
                        key={item.id}
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-primary/5 dark:bg-primary/10'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/50'
                        }`}
                      >
                        {/* Checkbox Per Baris */}
                        <TableCell className="text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleRow(item.id)}
                            className="size-4 rounded text-primary focus:ring-primary/20 border-gray-300 dark:border-gray-600 cursor-pointer"
                          />
                        </TableCell>

                        {/* No */}
                        <TableCell className="text-center text-xs font-medium text-gray-500">
                          {rowNumber}
                        </TableCell>

                        {/* Penerima & Rekening */}
                        <TableCell className="text-xs">
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white">{item.nama_penerima}</p>
                            {item.nip_nik && (
                              <p className="font-mono text-[11px] text-gray-500 dark:text-gray-400">
                                NIP/NIK: {item.nip_nik}
                              </p>
                            )}
                            {(item.nama_bank || item.no_rekening) && (
                              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                🏦 {item.nama_bank} {item.no_rekening ? `(${item.no_rekening})` : ''}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        {/* Kontak (No HP / WA) */}
                        <TableCell className="text-xs">
                          <div className="flex flex-col gap-0.5">
                            {item.no_hp ? (
                              <a
                                href={item.wa_link}
                                target="_blank"
                                rel="noreferrer"
                                title="Buka Chat WhatsApp Web"
                                className="font-mono font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1 hover:underline"
                              >
                                <span>{item.no_hp}</span>
                                <ExternalLink size={11} />
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800">
                                <AlertCircle size={10} />
                                <span>No HP Belum Ada</span>
                              </span>
                            )}
                            {item.email && (
                              <span className="text-[11px] text-gray-400 truncate max-w-[140px]" title={item.email}>
                                {item.email}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Perihal Pembayaran */}
                        <TableCell className="text-xs">
                          <div>
                            <p className="font-medium text-gray-800 dark:text-gray-200 line-clamp-2" title={item.perihal}>
                              {item.perihal}
                            </p>
                            {item.keterangan && (
                              <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5" title={item.keterangan}>
                                ℹ️ {item.keterangan}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        {/* Nominal */}
                        <TableCell className="text-right text-xs font-bold text-gray-900 dark:text-white">
                          {formatRupiah(item.nominal)}
                        </TableCell>

                        {/* Tanggal Transfer */}
                        <TableCell className="text-center text-xs text-gray-600 dark:text-gray-300">
                          {formatDateIndo(item.tanggal_transfer)}
                        </TableCell>

                        {/* Status */}
                        <TableCell className="text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => item.response_log && handleOpenLogModal(item)}
                              title={item.response_log ? 'Klik untuk lihat detail log respon' : undefined}
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full transition-opacity ${
                                item.response_log ? 'cursor-pointer hover:opacity-80' : ''
                              } ${
                                item.status === 'terkirim'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                  : item.status === 'gagal'
                                    ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                              }`}
                            >
                              {item.status === 'terkirim' ? (
                                <>
                                  <CheckCircle2 size={12} />
                                  <span>Terkirim</span>
                                </>
                              ) : item.status === 'gagal' ? (
                                <>
                                  <AlertCircle size={12} />
                                  <span>Gagal</span>
                                </>
                              ) : (
                                <>
                                  <Clock size={12} />
                                  <span>Belum Dikirim</span>
                                </>
                              )}
                            </button>
                            {item.dikirim_pada && (
                              <span className="text-[10px] text-gray-400 font-mono">
                                {formatDateTimeIndo(item.dikirim_pada)}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Aksi Baris */}
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {/* Tombol Kirim Notifikasi via Sadewa Frontend (Per Baris) */}
                            <button
                              type="button"
                              onClick={() => handleSendSingle(item)}
                              title={item.status === 'terkirim' ? 'Kirim Ulang via WhatsApp' : 'Kirim via WhatsApp'}
                              className={`size-7 rounded-lg flex items-center justify-center transition-colors ${
                                item.status === 'terkirim'
                                  ? 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                  : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              <Send size={14} />
                            </button>

                            {/* Tombol Preview Pesan & WhatsApp */}
                            <button
                              type="button"
                              onClick={() => handleOpenPreview(item)}
                              title="Lihat Format Pesan WhatsApp"
                              className="size-7 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                            >
                              <MessageSquare size={14} />
                            </button>

                            {/* Tombol Hapus */}
                            <button
                              type="button"
                              onClick={() => handleDeleteSingle(item)}
                              title="Hapus Baris"
                              className="size-7 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="pt-2">
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.lastPage}
              onPageChange={(page) => setCurrentPage(page)}
              totalItems={pagination.total}
              itemsPerPage={pagination.perPage}
              onItemsPerPageChange={(limit) => {
                setPerPage(limit);
                setCurrentPage(1);
              }}
            />
          </div>
        </Card>
      </div>

      {/* Modal Format Template Pesan WhatsApp */}
      <Modal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        title="Pengaturan Format Template Pesan WhatsApp"
        size="lg"
      >
        <div className="space-y-4 text-xs">
          {/* Header Info Banner berdasarkan Role Akses */}
          {canEditTemplate ? (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl flex items-start gap-2.5">
              <Sparkles size={16} className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="text-blue-800 dark:text-blue-300 leading-relaxed">
                Anda memiliki hak akses untuk mengubah format template pesan (Role:{' '}
                <span className="font-semibold">{userRoles.join(', ') || 'Administrator'}</span>). Klik variabel di bawah untuk menyisipkan ke dalam teks.
              </div>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5">
              <Lock size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-amber-800 dark:text-amber-300 leading-relaxed">
                Peran Anda (<strong>keuangan-supervisor</strong>) hanya memiliki hak akses melihat (<strong>read-only</strong>) dan <strong>tidak diizinkan mengubah format template pesan</strong>.
              </div>
            </div>
          )}

          {/* Daftar Variabel Dinamis (Pills) */}
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Variabel Tag yang Tersedia (Klik untuk Menyisipkan):
            </label>
            <div className="flex flex-wrap gap-1.5">
              {templatePlaceholders.map((p) => (
                <button
                  key={p.tag}
                  type="button"
                  disabled={!canEditTemplate}
                  onClick={() => handleInsertPlaceholder(p.tag)}
                  title={p.desc}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border transition-colors ${
                    canEditTemplate
                      ? 'bg-gray-100 hover:bg-primary/10 hover:border-primary text-primary dark:bg-gray-800 dark:border-gray-700 cursor-pointer'
                      : 'bg-gray-100 text-gray-400 dark:bg-gray-800 cursor-not-allowed opacity-60'
                  }`}
                >
                  {p.tag} <span className="font-normal font-sans text-gray-500 text-[10px]">({p.desc})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Editor Textarea */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-semibold text-gray-700 dark:text-gray-300">
                  Teks Format Template
                </label>
                {canEditTemplate && (
                  <button
                    type="button"
                    onClick={() => setTemplateText(defaultTemplateText)}
                    className="text-[11px] text-primary hover:underline"
                  >
                    Reset Format Standar
                  </button>
                )}
              </div>
              <textarea
                ref={textareaRef}
                rows={11}
                value={templateText}
                readOnly={!canEditTemplate}
                onChange={(e) => setTemplateText(e.target.value)}
                placeholder="Tuliskan format pesan notifikasi..."
                className={`w-full p-3 rounded-xl border font-sans text-xs leading-relaxed focus:outline-none ${
                  canEditTemplate
                    ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-400 cursor-not-allowed'
                }`}
              />
            </div>

            {/* Live Preview Kotak WhatsApp */}
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Pratinjau Live Pesan WhatsApp
              </label>
              <div className="bg-[#e5ddd5] dark:bg-gray-900/80 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 min-h-[220px]">
                <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none shadow-xs text-xs text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed font-sans">
                  {renderTemplatePreview(templateText) || 'Pratinjau pesan kosong.'}
                  <div className="text-[10px] text-gray-400 text-right mt-1.5 flex items-center justify-end gap-1">
                    <span>16/11/2026</span>
                    <Check size={12} className="text-blue-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Opsi Update Pesan Pending */}
          {canEditTemplate && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="updatePendingCheck"
                checked={updatePendingWithNewTemplate}
                onChange={(e) => setUpdatePendingWithNewTemplate(e.target.checked)}
                className="size-4 rounded text-primary focus:ring-primary/20 border-gray-300 dark:border-gray-600 cursor-pointer"
              />
              <label
                htmlFor="updatePendingCheck"
                className="text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none"
              >
                Terapkan format baru ini ke data yang berstatus <strong>Belum Terkirim (pending)</strong> saat disimpan.
              </label>
            </div>
          )}

          {/* Footer Modal Template */}
          <div className="flex justify-end items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsTemplateModalOpen(false)}
            >
              {canEditTemplate ? 'Batal' : 'Tutup'}
            </Button>
            {canEditTemplate && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={templateSaving || templateLoading}
                onClick={handleSaveTemplate}
                className="flex items-center gap-1.5"
              >
                {templateSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                <span>{templateSaving ? 'Menyimpan...' : 'Simpan Format Template'}</span>
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal Pengaturan API WhatsApp Sadewa */}
      <Modal
        isOpen={isSadewaModalOpen}
        onClose={() => setIsSadewaModalOpen(false)}
        title="Pengaturan Gateway WhatsApp (Sadewa API)"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl flex items-start gap-2.5">
            <Info size={16} className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-blue-800 dark:text-blue-300 leading-relaxed">
              Pengiriman notifikasi WhatsApp dilakukan <strong>langsung dari browser (frontend)</strong> menggunakan API Gateway Sadewa BPS tanpa melalui backend aplikasi.
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              URL Endpoint API Sadewa
            </label>
            <input
              type="text"
              value={tempApiUrl}
              onChange={(e) => setTempApiUrl(e.target.value)}
              placeholder="https://sadewa.statapps.dev/api/v1/send-message"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Default: <code className="text-primary">https://sadewa.statapps.dev/api/v1/send-message</code>
            </p>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Token / API Key Sadewa
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                placeholder="Masukkan API Key / Token Sadewa..."
                className="w-full pl-3 pr-10 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              Kunci disimpan aman di penyimpanan lokal (localStorage) browser Anda.
            </p>
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={testingConnection}
              onClick={handleTestSadewaConnection}
              className="flex items-center gap-1.5"
            >
              {testingConnection ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              <span>{testingConnection ? 'Menguji...' : 'Uji Koneksi API'}</span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsSadewaModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSaveSadewaConfig}
                className="flex items-center gap-1.5"
              >
                <Check size={13} />
                <span>Simpan Pengaturan</span>
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Modal Progress Pengiriman Notifikasi Massal */}
      <Modal
        isOpen={isBatchProgressModalOpen}
        onClose={() => {
          if (batchProgress.isComplete) {
            setIsBatchProgressModalOpen(false);
          }
        }}
        title="Proses Pengiriman Notifikasi WhatsApp Massal"
        size="md"
      >
        <div className="space-y-4 text-xs">
          {/* Progress Bar Header */}
          <div>
            <div className="flex justify-between items-center mb-1 text-xs">
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                Kemajuan Pengiriman
              </span>
              <span className="font-bold font-mono text-primary">
                {batchProgress.current} / {batchProgress.total} ({batchProgress.total > 0 ? Math.round((batchProgress.current / batchProgress.total) * 100) : 0}%)
              </span>
            </div>

            {/* Progress Bar Track */}
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${batchProgress.total > 0 ? (batchProgress.current / batchProgress.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* Status Text */}
          <div className="p-3 bg-gray-50 dark:bg-gray-800/80 rounded-xl space-y-1">
            <div className="flex items-center gap-2">
              {!batchProgress.isComplete ? (
                <Loader2 size={14} className="animate-spin text-primary" />
              ) : batchProgress.failCount === 0 ? (
                <CheckCircle2 size={14} className="text-emerald-500" />
              ) : (
                <AlertCircle size={14} className="text-amber-500" />
              )}
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {batchProgress.currentRecipient || 'Mempersiapkan pengiriman...'}
              </span>
            </div>

            <div className="flex items-center gap-4 text-[11px] pt-1 border-t border-gray-200 dark:border-gray-700 mt-2">
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                ✓ Berhasil: {batchProgress.successCount}
              </span>
              <span className="text-red-500 font-semibold">
                ✕ Gagal: {batchProgress.failCount}
              </span>
            </div>
          </div>

          {/* List of Sending Logs */}
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Log Pengiriman:
            </p>
            {batchProgress.logs.map((log, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/60 text-[11px]"
              >
                <div className="flex items-center gap-2">
                  {log.status === 'success' ? (
                    <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle size={13} className="text-red-500 shrink-0" />
                  )}
                  <span className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-[180px]">
                    {log.nama}
                  </span>
                  <span className="text-gray-400 font-mono text-[10px]">({log.phone})</span>
                </div>
                <span
                  className={`text-[10px] font-semibold ${
                    log.status === 'success' ? 'text-emerald-600' : 'text-red-500'
                  }`}
                >
                  {log.message}
                </span>
              </div>
            ))}
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end items-center pt-3 border-t border-gray-100 dark:border-gray-800">
            {!batchProgress.isComplete ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  isCancellingBatchRef.current = true;
                }}
                className="text-red-500 hover:text-red-600"
              >
                Hentikan Pengiriman
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setIsBatchProgressModalOpen(false);
                  setSelectedIds([]);
                }}
              >
                Selesai & Tutup
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal Preview Pesan WhatsApp */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title="Preview Pesan Notifikasi Keuangan"
        size="md"
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 dark:bg-gray-800/80 rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Penerima:</span>
                <span className="font-bold text-gray-900 dark:text-white">{selectedItem.nama_penerima}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Nomor WhatsApp:</span>
                <span className="font-mono text-emerald-600 font-semibold">{selectedItem.no_hp || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Nominal:</span>
                <span className="font-bold text-gray-900 dark:text-white">{formatRupiah(selectedItem.nominal)}</span>
              </div>
            </div>

            {/* Bubble Chat WhatsApp Mockup */}
            <div className="bg-[#e5ddd5] dark:bg-gray-900/80 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
              <div className="bg-white dark:bg-gray-800 p-3.5 rounded-2xl rounded-tl-none shadow-xs text-xs text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed font-sans max-w-sm">
                {selectedItem.pesan_notifikasi || 'Pesan notifikasi pembayaran keuangan.'}
                <div className="text-[10px] text-gray-400 text-right mt-1.5 flex items-center justify-end gap-1">
                  <span>{formatDateIndo(selectedItem.tanggal_transfer)}</span>
                  {selectedItem.status === 'terkirim' && <Check size={12} className="text-blue-500" />}
                </div>
              </div>
            </div>

            {/* Tombol Aksi Modal */}
            <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-800">
              <Button variant="outline" size="sm" onClick={() => setIsPreviewModalOpen(false)}>
                Tutup
              </Button>

              <div className="flex items-center gap-2">
                {selectedItem.no_hp && (
                  <a
                    href={selectedItem.wa_link}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 flex items-center gap-1.5 transition-colors"
                    title="Buka Chat Manual di WhatsApp Web"
                  >
                    <ExternalLink size={13} />
                    <span>Buka di WA Web</span>
                  </a>
                )}

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setIsPreviewModalOpen(false);
                    handleSendSingle(selectedItem);
                  }}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Send size={13} />
                  <span>Kirim via Sadewa WA</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Detail Log Respon API */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title="Detail Log Respon Pengiriman"
        size="md"
      >
        {logModalData && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <span className="font-semibold text-gray-700 dark:text-gray-300">Penerima:</span>
              <span className="font-bold text-gray-900 dark:text-white">
                {logModalData.nama_penerima} ({logModalData.no_hp || 'No HP Kosong'})
              </span>
            </div>

            <div>
              <label className="block font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Respon Gateway WhatsApp:
              </label>
              <pre className="p-3 bg-gray-900 text-emerald-400 rounded-xl font-mono text-[11px] overflow-x-auto whitespace-pre-wrap max-h-60">
                {(() => {
                  try {
                    return JSON.stringify(JSON.parse(logModalData.response_log), null, 2);
                  } catch {
                    return logModalData.response_log || 'Tidak ada catatan respon.';
                  }
                })()}
              </pre>
            </div>

            <div className="flex justify-between items-center pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsLogModalOpen(false);
                  handleSendSingle(logModalData);
                }}
                className="text-emerald-600"
              >
                Coba Kirim Ulang
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsLogModalOpen(false)}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default KeuanganNotifikasi;
