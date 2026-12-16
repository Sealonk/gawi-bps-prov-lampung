import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Send,
  Zap,
  CalendarDays,
  Search,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
  Wand2,
  Eye,
  EyeOff,
  Check,
  Key,
  Tags,
  Settings,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import { showAlert } from '../../lib/sweetalert';
import { useAuth } from '../../contexts/AuthContext';
import {
  getKeuanganKategoris,
  createKolektifKeuanganNotifikasi,
  getKeuanganRecapPenerima,
  storeKeuanganRecap,
  sendBatchKeuanganNotifikasi,
  getSadewaConfig,
  saveSadewaConfig,
  sendSadewaWhatsAppMessage,
} from '../../services/keuanganService';

const formatRupiah = (val) => `Rp ${new Intl.NumberFormat('id-ID').format(Number(val) || 0)}`;

const currentPeriode = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const SEND_DELAY_MS = 600;

const KeuanganBlast = () => {
  const { user } = useAuth();
  const isCancellingRef = useRef(false);

  const userRoles = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean)
    : [];
  const isSupervisor =
    userRoles.includes('keuangan-supervisor') ||
    (userRoles.some((r) => r.endsWith('-supervisor')) &&
      !userRoles.some((r) => r.endsWith('superadmin') || r.endsWith('-admin')));

  const [mode, setMode] = useState('kategori'); // 'kategori' | 'rekap'
  const [kategoris, setKategoris] = useState([]);

  // Sadewa config
  const [isSadewaModalOpen, setIsSadewaModalOpen] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState('');
  const [tempApiKey, setTempApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  // ---- Mode Kategori ----
  const [kategoriId, setKategoriId] = useState('');
  const [periode, setPeriode] = useState(currentPeriode());
  const [tanggalTransfer, setTanggalTransfer] = useState('');
  const [rows, setRows] = useState([{ nama_penerima: '', nip_nik: '', no_hp: '', nominal: '', keterangan: '' }]);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [fillNominal, setFillNominal] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  // ---- Mode Rekap ----
  const [rekapPeriode, setRekapPeriode] = useState(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [rekapLoading, setRekapLoading] = useState(false);
  const [rekapRows, setRekapRows] = useState([]);
  const [rekapSelected, setRekapSelected] = useState([]);
  const [rekapSearch, setRekapSearch] = useState('');
  const [rekapLoaded, setRekapLoaded] = useState(false);

  // ---- Progress ----
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [progress, setProgress] = useState({
    total: 0,
    current: 0,
    successCount: 0,
    failCount: 0,
    isComplete: false,
    currentRecipient: '',
    logs: [],
  });

  const selectedKategori = useMemo(
    () => kategoris.find((k) => String(k.id) === String(kategoriId)) || null,
    [kategoris, kategoriId]
  );

  const fetchKategoris = useCallback(async () => {
    try {
      const res = await getKeuanganKategoris({ active_only: 1 });
      const raw = Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.data) ? res.data.data : [];
      setKategoris(raw.filter((k) => !k.is_rekap));
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Gagal memuat kategori.');
    }
  }, []);

  useEffect(() => {
    fetchKategoris();
  }, [fetchKategoris]);

  // ===================== Sadewa Config =====================
  const openSadewaModal = () => {
    const cfg = getSadewaConfig();
    setTempApiUrl(cfg.apiUrl);
    setTempApiKey(cfg.apiKey);
    setIsSadewaModalOpen(true);
  };

  const ensureApiKey = async () => {
    const cfg = getSadewaConfig();
    if (cfg.apiKey) return true;
    const confirmed = await showAlert.confirm(
      'API Key Belum Diisi',
      'API Key WhatsApp Sadewa belum dikonfigurasi. Buka pengaturan sekarang?',
      'Buka Pengaturan'
    );
    if (confirmed.isConfirmed) openSadewaModal();
    return false;
  };

  const handleSaveSadewa = () => {
    saveSadewaConfig({ apiUrl: tempApiUrl, apiKey: tempApiKey });
    setIsSadewaModalOpen(false);
    showAlert.success('Konfigurasi WhatsApp Sadewa berhasil disimpan.');
  };

  // ===================== Progress Sender =====================
  const runBlast = async (recipients) => {
    const cfg = getSadewaConfig();
    if (!cfg.apiKey) {
      showAlert.error('API Key WhatsApp Sadewa belum dikonfigurasi.');
      return;
    }

    const valid = recipients.filter((r) => r.no_hp);
    const invalid = recipients.filter((r) => !r.no_hp);

    isCancellingRef.current = false;
    setProgress({
      total: recipients.length,
      current: invalid.length,
      successCount: 0,
      failCount: invalid.length,
      isComplete: false,
      currentRecipient: '',
      logs: invalid.map((r) => ({
        id: r.id,
        nama: r.nama_penerima,
        phone: '-',
        status: 'failed',
        message: 'Nomor HP tidak tersedia',
      })),
    });
    setIsProgressOpen(true);

    const results = invalid.map((r) => ({
      id: r.id,
      status: 'gagal',
      response_log: 'Nomor HP tidak tersedia di data pegawai/mitra',
    }));

    let success = 0;
    let failed = invalid.length;

    for (let i = 0; i < valid.length; i++) {
      if (isCancellingRef.current) break;
      const item = valid[i];

      setProgress((prev) => ({
        ...prev,
        current: prev.current + 1,
        currentRecipient: `${item.nama_penerima} (${item.no_hp})`,
      }));

      try {
        const res = await sendSadewaWhatsAppMessage({
          phone: item.no_hp,
          message: item.pesan_notifikasi,
          apiUrl: cfg.apiUrl,
          apiKey: cfg.apiKey,
        });
        success++;
        results.push({ id: item.id, status: 'terkirim', response_log: JSON.stringify(res) });
        setProgress((prev) => ({
          ...prev,
          successCount: success,
          logs: [{ id: item.id, nama: item.nama_penerima, phone: item.no_hp, status: 'success', message: 'Berhasil dikirim' }, ...prev.logs],
        }));
      } catch (err) {
        failed++;
        results.push({ id: item.id, status: 'gagal', response_log: err.message || 'Gagal mengirim' });
        setProgress((prev) => ({
          ...prev,
          failCount: failed,
          logs: [{ id: item.id, nama: item.nama_penerima, phone: item.no_hp, status: 'failed', message: err.message || 'Gagal mengirim' }, ...prev.logs],
        }));
      }

      if (i < valid.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, SEND_DELAY_MS));
      }
    }

    try {
      if (results.length > 0) {
        await sendBatchKeuanganNotifikasi({ results });
      }
    } catch (e) {
      console.error('Failed to persist blast results:', e);
    }

    setProgress((prev) => ({
      ...prev,
      isComplete: true,
      currentRecipient: isCancellingRef.current
        ? 'Pengiriman dihentikan oleh pengguna'
        : 'Semua proses pengiriman telah selesai!',
    }));
  };

  // ===================== Mode Kategori Handlers =====================
  const addRow = () => {
    setRows((prev) => [...prev, { nama_penerima: '', nip_nik: '', no_hp: '', nominal: '', keterangan: '' }]);
  };

  const removeRow = (idx) => {
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const updateRow = (idx, key, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  };

  const fillAllNominal = () => {
    if (!fillNominal) {
      showAlert.warning('Isi nominal pada kolom "Isi Semua" terlebih dahulu.');
      return;
    }
    setRows((prev) => prev.map((r) => ({ ...r, nominal: fillNominal })));
  };

  const buildKategoriPayload = () =>
    rows
      .filter((r) => (r.nama_penerima || '').trim())
      .map((r) => ({
        nama_penerima: r.nama_penerima.trim(),
        nip_nik: r.nip_nik.trim() || null,
        no_hp: r.no_hp.trim() || null,
        nominal: Number(String(r.nominal).replace(/[^\d]/g, '')) || 0,
        keterangan: r.keterangan.trim() || null,
      }));

  const handleSubmitKategori = async (sendNow) => {
    if (!kategoriId) {
      showAlert.warning('Pilih kategori terlebih dahulu.');
      return;
    }
    const payloadRows = buildKategoriPayload();
    if (payloadRows.length === 0) {
      showAlert.warning('Minimal satu penerima harus diisi.');
      return;
    }
    if (payloadRows.some((r) => !r.nominal)) {
      showAlert.warning('Nominal setiap penerima wajib diisi.');
      return;
    }
    if (sendNow && !(await ensureApiKey())) return;

    setSubmitLoading(true);
    try {
      const res = await createKolektifKeuanganNotifikasi({
        kategori_id: Number(kategoriId),
        periode,
        tanggal_transfer: tanggalTransfer || null,
        rows: payloadRows,
      });

      const created = res?.data || [];
      showAlert.success(res?.message || `${created.length} data notifikasi disiapkan.`);

      if (sendNow && created.length > 0) {
        await runBlast(created);
      } else {
        setRows([{ nama_penerima: '', nip_nik: '', no_hp: '', nominal: '', keterangan: '' }]);
      }
    } catch (err) {
      const errors = err?.response?.data?.errors;
      showAlert.error(errors ? Object.values(errors).flat().join('\n') : err?.response?.data?.message || 'Gagal menyimpan blast.');
    } finally {
      setSubmitLoading(false);
    }
  };

  // ===================== Mode Rekap Handlers =====================
  const fetchRekap = async () => {
    if (!rekapPeriode) {
      showAlert.warning('Pilih periode rekap.');
      return;
    }
    setRekapLoading(true);
    try {
      const res = await getKeuanganRecapPenerima({ periode: rekapPeriode });
      const list = res?.data?.penerima || [];
      setRekapRows(list);
      setRekapSelected(list.filter((r) => r.no_hp).map((r) => r.nip_nik || r.nama_penerima));
      setRekapLoaded(true);
      if (list.length === 0) {
        showAlert.warning('Tidak ada data pendapatan pada periode tersebut.');
      }
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Gagal memuat data rekap.');
    } finally {
      setRekapLoading(false);
    }
  };

  const filteredRekap = useMemo(() => {
    const q = rekapSearch.trim().toLowerCase();
    if (!q) return rekapRows;
    return rekapRows.filter(
      (r) =>
        String(r.nama_penerima || '').toLowerCase().includes(q) ||
        String(r.nip_nik || '').toLowerCase().includes(q)
    );
  }, [rekapRows, rekapSearch]);

  const toggleRekap = (key) => {
    setRekapSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const selectedRekapRows = useMemo(
    () => rekapRows.filter((r) => rekapSelected.includes(r.nip_nik || r.nama_penerima)),
    [rekapRows, rekapSelected]
  );

  const totalBersihSelected = selectedRekapRows.reduce((acc, r) => acc + (Number(r.total_bersih) || 0), 0);

  const handleSubmitRekap = async () => {
    if (selectedRekapRows.length === 0) {
      showAlert.warning('Pilih minimal satu penerima rekap.');
      return;
    }
    if (!(await ensureApiKey())) return;

    const confirmed = await showAlert.confirm(
      'Blast Rekap Bulanan?',
      `Kirim rekap pendapatan periode ${rekapPeriode} ke ${selectedRekapRows.length} penerima?`,
      `Kirim (${selectedRekapRows.length}) Pesan`
    );
    if (!confirmed.isConfirmed) return;

    setSubmitLoading(true);
    try {
      const res = await storeKeuanganRecap({
        periode: rekapPeriode,
        penerima: selectedRekapRows.map((r) => ({ nip_nik: r.nip_nik })),
      });
      const created = res?.data || [];
      showAlert.success(res?.message || `${created.length} data rekap disiapkan.`);
      if (created.length > 0) {
        await runBlast(created);
      }
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Gagal menyiapkan blast rekap.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const previewMessage = (() => {
    if (mode === 'kategori') {
      const r = rows[previewIndex];
      if (!r) return '';
      return `${selectedKategori?.nama || 'Kategori'} • ${periode}
Halo ${r.nama_penerima || '{nama}'},
${selectedKategori?.template || 'Template kategori belum diatur.'}`;
    }
    const row = rekapRows.find((x) => (x.nip_nik || x.nama_penerima) === previewIndex);
    return row?.pesan_rekap || '';
  })();

  if (isSupervisor) {
    return (
      <Layout>
        <div className="space-y-6">
          <PageHeader
            icon={<Zap size={22} />}
            title="Blast Notifikasi"
            subtitle="Halaman ini tidak tersedia untuk peran supervisor (read-only)."
            breadcrumbItems={[
              { label: 'Home', to: '/', icon: 'home' },
              { label: 'Keuangan', to: '#' },
              { label: 'Blast', to: '/keuangan/blast' },
            ]}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<Zap size={22} />}
          title="Blast Notifikasi Keuangan"
          subtitle="Susun penerima, siapkan pesan, lalu kirim langsung via WhatsApp Sadewa dari browser."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Keuangan', to: '#' },
            { label: 'Blast', to: '/keuangan/blast' },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setMode('kategori')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'kategori' ? 'bg-white dark:bg-gray-700 text-primary shadow-xs' : 'text-gray-500'
              }`}
            >
              <Tags size={14} /> Blast per Kategori
            </button>
            <button
              type="button"
              onClick={() => setMode('rekap')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'rekap' ? 'bg-white dark:bg-gray-700 text-primary shadow-xs' : 'text-gray-500'
              }`}
            >
              <CalendarDays size={14} /> Rekap Bulanan
            </button>
          </div>

          <Button
            variant="outline"
            onClick={openSadewaModal}
            className="flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold"
          >
            <Settings size={14} /> Gateway WA
          </Button>
        </div>

        {mode === 'kategori' ? (
          <Card className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Kategori <span className="text-red-500">*</span>
                </label>
                <select
                  value={kategoriId}
                  onChange={(e) => setKategoriId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs"
                >
                  <option value="">-- Pilih Kategori --</option>
                  {kategoris.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} ({k.jenis})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Periode <span className="text-red-500">*</span>
                </label>
                <input
                  type="month"
                  value={periode}
                  onChange={(e) => setPeriode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal Transfer</label>
                <input
                  type="date"
                  value={tanggalTransfer}
                  onChange={(e) => setTanggalTransfer(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-gray-500">
                Total penerima: <strong>{rows.filter((r) => r.nama_penerima.trim()).length}</strong>
              </p>
              <div className="flex items-center gap-2">
                <input
                  value={fillNominal}
                  onChange={(e) => setFillNominal(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Nominal sama"
                  className="w-28 px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-mono"
                />
                <Button variant="outline" size="sm" onClick={fillAllNominal} className="flex items-center gap-1.5">
                  <Wand2 size={13} /> Isi Semua
                </Button>
                <Button variant="outline" size="sm" onClick={addRow} className="flex items-center gap-1.5">
                  <Plus size={13} /> Tambah Penerima
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 dark:bg-gray-800/60">
                  <tr className="text-[10px] uppercase tracking-wider text-gray-500">
                    <th className="px-2 py-2 text-center w-10">#</th>
                    <th className="px-2 py-2 text-left">Nama Penerima</th>
                    <th className="px-2 py-2 text-left">NIP/NIK</th>
                    <th className="px-2 py-2 text-left">No HP</th>
                    <th className="px-2 py-2 text-left">Nominal</th>
                    <th className="px-2 py-2 text-left">Keterangan</th>
                    <th className="px-2 py-2 text-center w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr key={idx} className="border-t border-gray-100 dark:border-gray-800">
                      <td className="px-2 py-1.5 text-center text-gray-400">{idx + 1}</td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.nama_penerima}
                          onChange={(e) => updateRow(idx, 'nama_penerima', e.target.value)}
                          placeholder="Nama lengkap"
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.nip_nik}
                          onChange={(e) => updateRow(idx, 'nip_nik', e.target.value)}
                          placeholder="NIP/NIK"
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.no_hp}
                          onChange={(e) => updateRow(idx, 'no_hp', e.target.value)}
                          placeholder="08xxxx"
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.nominal}
                          onChange={(e) => updateRow(idx, 'nominal', e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.keterangan}
                          onChange={(e) => updateRow(idx, 'keterangan', e.target.value)}
                          placeholder="Opsional"
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewIndex(idx)}
                            className="size-7 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center"
                            title="Pratinjau pesan"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow(idx)}
                            className="size-7 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center"
                            title="Hapus baris"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button variant="outline" size="sm" disabled={submitLoading} onClick={() => handleSubmitKategori(false)}>
                Simpan Saja
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={submitLoading}
                onClick={() => handleSubmitKategori(true)}
                className="flex items-center gap-1.5"
              >
                {submitLoading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                <span>Simpan & Blast WhatsApp</span>
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="text-xs">
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Periode Rekap <span className="text-red-500">*</span>
                </label>
                <input
                  type="month"
                  value={rekapPeriode}
                  onChange={(e) => {
                    setRekapPeriode(e.target.value);
                    setRekapLoaded(false);
                    setRekapRows([]);
                    setRekapSelected([]);
                  }}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={rekapLoading}
                onClick={fetchRekap}
                className="flex items-center gap-1.5 h-9"
              >
                {rekapLoading ? <Loader2 size={13} className="animate-spin" /> : <Users size={13} />}
                <span>Muat Penerima Rekap</span>
              </Button>
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={rekapSearch}
                  onChange={(e) => setRekapSearch(e.target.value)}
                  placeholder="Cari nama atau NIP..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs"
                />
              </div>
            </div>

            {rekapLoaded && (
              <>
                <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 dark:bg-gray-800/60 sticky top-0">
                      <tr className="text-[10px] uppercase tracking-wider text-gray-500">
                        <th className="px-2 py-2 text-center w-10">
                          <input
                            type="checkbox"
                            checked={filteredRekap.length > 0 && filteredRekap.every((r) => rekapSelected.includes(r.nip_nik || r.nama_penerima))}
                            onChange={(e) => {
                              const keys = filteredRekap.map((r) => r.nip_nik || r.nama_penerima);
                              setRekapSelected((prev) => (e.target.checked ? [...new Set([...prev, ...keys])] : prev.filter((k) => !keys.includes(k))));
                            }}
                            className="size-3.5 rounded"
                          />
                        </th>
                        <th className="px-2 py-2 text-left">Nama</th>
                        <th className="px-2 py-2 text-left">NIP/NIK</th>
                        <th className="px-2 py-2 text-left">No HP</th>
                        <th className="px-2 py-2 text-right">Pendapatan</th>
                        <th className="px-2 py-2 text-right">Potongan</th>
                        <th className="px-2 py-2 text-right">Total Bersih</th>
                        <th className="px-2 py-2 text-center w-14">Detail</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRekap.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-gray-400">
                            Tidak ada data penerima.
                          </td>
                        </tr>
                      ) : (
                        filteredRekap.map((r) => {
                          const key = r.nip_nik || r.nama_penerima;
                          return (
                            <tr key={key} className="border-t border-gray-100 dark:border-gray-800">
                              <td className="px-2 py-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={rekapSelected.includes(key)}
                                  onChange={() => toggleRekap(key)}
                                  className="size-3.5 rounded"
                                />
                              </td>
                              <td className="px-2 py-1.5 font-semibold text-gray-800 dark:text-gray-100">{r.nama_penerima}</td>
                              <td className="px-2 py-1.5 font-mono text-gray-600 dark:text-gray-300">{r.nip_nik || '-'}</td>
                              <td className="px-2 py-1.5 font-mono">
                                {r.no_hp ? (
                                  <span className="text-emerald-600">{r.no_hp}</span>
                                ) : (
                                  <span className="text-red-500">Kosong</span>
                                )}
                              </td>
                              <td className="px-2 py-1.5 text-right font-mono text-emerald-600">{formatRupiah(r.total_pendapatan)}</td>
                              <td className="px-2 py-1.5 text-right font-mono text-red-500">{formatRupiah(r.total_potongan)}</td>
                              <td className="px-2 py-1.5 text-right font-mono font-bold">{formatRupiah(r.total_bersih)}</td>
                              <td className="px-2 py-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => setPreviewIndex(key)}
                                  className="size-7 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center mx-auto"
                                  title="Pratinjau pesan rekap"
                                >
                                  <Eye size={14} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
                  <p className="text-gray-600 dark:text-gray-300">
                    Terpilih: <strong>{selectedRekapRows.length}</strong> penerima · Total bersih:{' '}
                    <strong className="font-mono">{formatRupiah(totalBersihSelected)}</strong>
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={submitLoading || selectedRekapRows.length === 0}
                    onClick={handleSubmitRekap}
                    className="flex items-center gap-1.5"
                  >
                    {submitLoading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>Blast Rekap WhatsApp</span>
                  </Button>
                </div>
              </>
            )}
          </Card>
        )}
      </div>

      {/* Modal Pratinjau Pesan */}
      <Modal
        isOpen={previewIndex !== null}
        onClose={() => setPreviewIndex(null)}
        title="Pratinjau Pesan WhatsApp"
        size="md"
      >
        <div className="bg-[#e5ddd5] dark:bg-gray-900/80 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700">
          <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none shadow-xs text-xs text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed">
            {previewMessage || 'Pratinjau pesan kosong.'}
          </div>
        </div>
      </Modal>

      {/* Modal Progress */}
      <Modal
        isOpen={isProgressOpen}
        onClose={() => {
          if (progress.isComplete) setIsProgressOpen(false);
        }}
        title="Proses Pengiriman WhatsApp"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="font-semibold text-gray-700 dark:text-gray-200">Kemajuan Pengiriman</span>
              <span className="font-bold font-mono text-primary">
                {progress.current} / {progress.total} ({progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%)
              </span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-300 rounded-full"
                style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
              />
            </div>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-gray-800/80 rounded-xl space-y-1">
            <div className="flex items-center gap-2">
              {!progress.isComplete ? (
                <Loader2 size={14} className="animate-spin text-primary" />
              ) : progress.failCount === 0 ? (
                <CheckCircle2 size={14} className="text-emerald-500" />
              ) : (
                <AlertCircle size={14} className="text-amber-500" />
              )}
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {progress.currentRecipient || 'Mempersiapkan pengiriman...'}
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] pt-1 border-t border-gray-200 dark:border-gray-700 mt-2">
              <span className="text-emerald-600 font-semibold">✓ Berhasil: {progress.successCount}</span>
              <span className="text-red-500 font-semibold">✕ Gagal: {progress.failCount}</span>
            </div>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {progress.logs.map((log, i) => (
              <div
                key={i}
                className={`flex items-start justify-between gap-2 p-1.5 rounded-lg ${
                  log.status === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'bg-red-50 dark:bg-red-950/30'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">{log.nama}</p>
                  <p className="text-[10px] text-gray-500 font-mono">{log.phone}</p>
                </div>
                <span
                  className={`text-[10px] font-semibold shrink-0 ${
                    log.status === 'success' ? 'text-emerald-600' : 'text-red-500'
                  }`}
                >
                  {log.status === 'success' ? 'Terkirim' : log.message}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
            {!progress.isComplete ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  isCancellingRef.current = true;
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
                  setIsProgressOpen(false);
                  setRows([{ nama_penerima: '', nip_nik: '', no_hp: '', nominal: '', keterangan: '' }]);
                  if (mode === 'rekap') fetchRekap();
                }}
              >
                Selesai & Tutup
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal Konfigurasi Sadewa */}
      <Modal isOpen={isSadewaModalOpen} onClose={() => setIsSadewaModalOpen(false)} title="Konfigurasi Gateway WhatsApp" size="md">
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <Key size={12} /> API URL
            </label>
            <input
              value={tempApiUrl}
              onChange={(e) => setTempApiUrl(e.target.value)}
              placeholder="https://sadewa.statapps.dev/api/v1/send-message"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <Key size={12} /> API Key
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                placeholder="Masukkan API Key Sadewa"
                className="w-full px-3 py-2 pr-9 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" size="sm" onClick={() => setIsSadewaModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveSadewa} className="flex items-center gap-1.5">
              <Check size={13} /> Simpan
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default KeuanganBlast;
