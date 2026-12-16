import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Tags,
  Plus,
  Search,
  Pencil,
  Trash2,
  FileText,
  Loader2,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  ArrowDownCircle,
  ArrowUpCircle,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Modal from '../../components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import { useAuth } from '../../contexts/AuthContext';
import {
  getKeuanganKategoris,
  createKeuanganKategori,
  updateKeuanganKategori,
  deleteKeuanganKategori,
  getKeuanganKategoriTemplate,
  updateKeuanganKategoriTemplate,
} from '../../services/keuanganService';

const DEFAULT_TEMPLATE_PREVIEW_HINT = 'Template default kategori';

const KeuanganKategori = () => {
  const { user } = useAuth();
  const textareaRef = useRef(null);

  const userRoles = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean)
    : [];

  const isSuperAdmin =
    userRoles.some((r) => typeof r === 'string' && r.endsWith('superadmin')) ||
    userRoles.includes('Super Admin');
  const isAdmin = userRoles.some((r) => typeof r === 'string' && r.endsWith('-admin'));
  const isKeuanganSupervisor =
    userRoles.includes('keuangan-supervisor') ||
    (userRoles.some((r) => r.endsWith('-supervisor')) && !isSuperAdmin && !isAdmin);

  const canManage = !isKeuanganSupervisor;

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formSaving, setFormSaving] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    kode: '',
    nama: '',
    jenis: 'pendapatan',
    urutan: 0,
    is_active: true,
  });

  const [isTemplateOpen, setIsTemplateOpen] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [templateSaving, setTemplateSaving] = useState(false);
  const [templateKategori, setTemplateKategori] = useState(null);
  const [templateText, setTemplateText] = useState('');
  const [defaultTemplateText, setDefaultTemplateText] = useState('');
  const [templatePlaceholders, setTemplatePlaceholders] = useState([]);
  const [updatePending, setUpdatePending] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getKeuanganKategoris({
        search: search.trim() || undefined,
        jenis: filterJenis || undefined,
      });
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch kategoris:', err);
      showAlert.error(err?.response?.data?.message || 'Gagal memuat data kategori.');
    } finally {
      setLoading(false);
    }
  }, [search, filterJenis]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateForm = () => {
    setEditingItem(null);
    setForm({ kode: '', nama: '', jenis: 'pendapatan', urutan: items.length + 1, is_active: true });
    setIsFormOpen(true);
  };

  const openEditForm = (item) => {
    setEditingItem(item);
    setForm({
      kode: item.kode || '',
      nama: item.nama || '',
      jenis: item.jenis || 'pendapatan',
      urutan: item.urutan ?? 0,
      is_active: item.is_active ?? true,
    });
    setIsFormOpen(true);
  };

  const handleSaveForm = async () => {
    if (!form.nama.trim()) {
      showAlert.warning('Nama kategori wajib diisi.');
      return;
    }

    if (!editingItem && !form.kode.trim()) {
      showAlert.warning('Kode kategori wajib diisi.');
      return;
    }

    setFormSaving(true);
    try {
      const payload = {
        nama: form.nama.trim(),
        jenis: form.jenis,
        urutan: Number(form.urutan) || 0,
        is_active: !!form.is_active,
      };
      if (form.kode.trim()) payload.kode = form.kode.trim().toUpperCase();

      if (editingItem) {
        const res = await updateKeuanganKategori(editingItem.id, payload);
        showAlert.success(res?.message || 'Kategori berhasil diperbarui.');
      } else {
        const res = await createKeuanganKategori(payload);
        showAlert.success(res?.message || 'Kategori berhasil ditambahkan.');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err) {
      const errors = err?.response?.data?.errors;
      if (errors) {
        showAlert.error(Object.values(errors).flat().join('\n'));
      } else {
        showAlert.error(err?.response?.data?.message || 'Gagal menyimpan kategori.');
      }
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Kategori?',
      `Hapus kategori "${item.nama}"? Kategori yang sudah dipakai pada data notifikasi tidak dapat dihapus.`
    );
    if (!result.isConfirmed) return;

    try {
      await deleteKeuanganKategori(item.id);
      showAlert.success('Kategori berhasil dihapus.');
      fetchData();
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Gagal menghapus kategori.');
    }
  };

  const openTemplateModal = async (item) => {
    setTemplateKategori(item);
    setIsTemplateOpen(true);
    setShowPreview(false);
    setTemplateLoading(true);
    try {
      const res = await getKeuanganKategoriTemplate(item.id);
      setTemplateText(res?.data?.template || '');
      setDefaultTemplateText(res?.data?.default_template || '');
      setTemplatePlaceholders(res?.data?.placeholders || []);
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Gagal memuat template kategori.');
    } finally {
      setTemplateLoading(false);
    }
  };

  const insertPlaceholder = (tag) => {
    if (!canManage) return;
    const textarea = textareaRef.current;
    if (!textarea) {
      setTemplateText((prev) => `${prev} ${tag}`);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newText = templateText.substring(0, start) + tag + templateText.substring(end);
    setTemplateText(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 50);
  };

  const handleSaveTemplate = async () => {
    if (!templateKategori) return;
    if (!templateText.trim()) {
      showAlert.warning('Template pesan tidak boleh kosong.');
      return;
    }

    setTemplateSaving(true);
    try {
      const res = await updateKeuanganKategoriTemplate(templateKategori.id, {
        template: templateText.trim(),
        update_pending: updatePending,
      });
      showAlert.success(res?.message || 'Template kategori berhasil disimpan.');
      setIsTemplateOpen(false);
      fetchData();
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Gagal menyimpan template kategori.');
    } finally {
      setTemplateSaving(false);
    }
  };

  const renderPreview = (tpl) => {
    if (!tpl) return '';
    return tpl
      .replaceAll('{nama}', 'Ahmad Fauzi, S.Stat.')
      .replaceAll('{nama_penerima}', 'Ahmad Fauzi, S.Stat.')
      .replaceAll('{nip}', '199001012014031001')
      .replaceAll('{nip_nik}', '199001012014031001')
      .replaceAll('{kategori}', templateKategori?.nama || 'Gaji')
      .replaceAll('{periode}', 'Oktober 2026')
      .replaceAll('{perihal}', `${templateKategori?.nama || 'Gaji'} Oktober 2026`)
      .replaceAll('{nominal}', 'Rp 1.850.000')
      .replaceAll('{rincian}', '• Gaji: Rp 3.200.000\n• Tunjangan Kinerja (TK): Rp 2.450.000\n• Potongan: -Rp 250.000')
      .replaceAll('{daftar_pendapatan}', '• Gaji: Rp 3.200.000\n• Tunjangan Kinerja (TK): Rp 2.450.000')
      .replaceAll('{daftar_potongan}', '• Potongan: Rp 250.000')
      .replaceAll('{total_pendapatan}', 'Rp 5.650.000')
      .replaceAll('{total_potongan}', 'Rp 250.000')
      .replaceAll('{total_bersih}', 'Rp 5.400.000')
      .replaceAll('{bank}', 'BRI')
      .replaceAll('{nama_bank}', 'BRI')
      .replaceAll('{rekening}', '1234-01-000567-50-8')
      .replaceAll('{no_rekening}', '1234-01-000567-50-8')
      .replaceAll('{tanggal}', '16/11/2026')
      .replaceAll('{tanggal_transfer}', '16/11/2026')
      .replaceAll('{keterangan}', 'ℹ️ *Keterangan:* Sudah ditransfer via CMS BRI.');
  };

  return (
    <Layout>
      <PageLoading visible={loading} />

      <div className="space-y-6">
        <PageHeader
          icon={<Tags size={22} />}
          title="Kategori Notifikasi Keuangan"
          subtitle="Kelola kategori pendapatan dan potongan beserta template pesan WhatsApp masing-masing."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Keuangan', to: '#' },
            { label: 'Kategori', to: '/keuangan/kategori' },
          ]}
        />

        <Card className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari kode atau nama kategori..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <select
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Semua Jenis</option>
                <option value="pendapatan">Pendapatan</option>
                <option value="potongan">Potongan</option>
              </select>
            </div>

            {canManage && (
              <Button
                variant="primary"
                onClick={openCreateForm}
                className="flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-semibold"
              >
                <Plus size={15} />
                <span>Tambah Kategori</span>
              </Button>
            )}
          </div>

          <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">NO</TableHeaderCell>
                  <TableHeaderCell>KODE</TableHeaderCell>
                  <TableHeaderCell>NAMA KATEGORI</TableHeaderCell>
                  <TableHeaderCell className="text-center">JENIS</TableHeaderCell>
                  <TableHeaderCell className="text-center">TEMPLATE</TableHeaderCell>
                  <TableHeaderCell className="text-center">STATUS</TableHeaderCell>
                  <TableHeaderCell className="text-center w-28">AKSI</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-40 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Tags className="size-8 text-gray-300 dark:text-gray-600" />
                        <p className="font-medium text-sm">Belum ada kategori</p>
                        <p className="text-xs text-gray-400">Tambahkan kategori terlebih dahulu sebelum melakukan blast.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, index) => (
                    <TableRow key={item.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                      <TableCell className="text-center text-xs font-medium text-gray-500">{index + 1}</TableCell>
                      <TableCell className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200">
                        {item.kode}
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="font-bold text-gray-900 dark:text-white">{item.nama}</p>
                        {item.is_rekap && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            <Sparkles size={10} /> Kategori sistem rekap bulanan
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {item.jenis === 'potongan' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800">
                            <ArrowDownCircle size={11} /> Potongan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                            <ArrowUpCircle size={11} /> Pendapatan
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-[11px] text-gray-500">
                          {item.template ? 'Kustom' : DEFAULT_TEMPLATE_PREVIEW_HINT}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            item.is_active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openTemplateModal(item)}
                            title="Atur template pesan"
                            className="size-7 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center transition-colors"
                          >
                            <FileText size={14} />
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditForm(item)}
                                title="Ubah kategori"
                                className="size-7 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                              >
                                <Pencil size={14} />
                              </button>
                              {!item.is_rekap && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item)}
                                  title="Hapus kategori"
                                  className="size-7 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center transition-colors"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* Modal Form Kategori */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingItem ? 'Ubah Kategori' : 'Tambah Kategori'}
        size="md"
      >
        <div className="space-y-4 text-sm">
          <div className="space-y-4">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Kode Kategori <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                value={form.kode}
                onChange={(e) => setForm((prev) => ({ ...prev, kode: e.target.value.toUpperCase() }))}
                placeholder="Contoh: GAJI"
                className="font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Nama Kategori <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                value={form.nama}
                onChange={(e) => setForm((prev) => ({ ...prev, nama: e.target.value }))}
                placeholder="Contoh: Gaji"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Jenis</label>
              <Select
                value={form.jenis}
                onChange={(e) => setForm((prev) => ({ ...prev, jenis: e.target.value }))}
              >
                <option value="pendapatan">Pendapatan</option>
                <option value="potongan">Potongan</option>
              </Select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Urutan</label>
              <Input
                type="number"
                min="0"
                value={form.urutan}
                onChange={(e) => setForm((prev) => ({ ...prev, urutan: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              id="kategoriActiveCheck"
              checked={form.is_active}
              onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
              className="size-4 rounded text-primary focus:ring-primary/20 border-gray-300 dark:border-gray-600 cursor-pointer"
            />
            <label htmlFor="kategoriActiveCheck" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              Kategori aktif (dapat dipilih saat blast)
            </label>
          </div>

          <div className="flex justify-end items-center gap-2.5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" onClick={() => setIsFormOpen(false)}>
              Batal
            </Button>
            <Button
              variant="primary"
              disabled={formSaving}
              onClick={handleSaveForm}
            >
              {formSaving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Template Kategori */}
      <Modal
        isOpen={isTemplateOpen}
        onClose={() => setIsTemplateOpen(false)}
        title={`Template Pesan - ${templateKategori?.nama || ''}`}
        size="lg"
      >
        <div className="space-y-4 text-xs">
          {templateLoading ? (
            <div className="flex items-center justify-center py-10 text-gray-500 gap-2">
              <Loader2 size={16} className="animate-spin" />
              <span>Memuat template...</span>
            </div>
          ) : (
            <>
              {!canManage && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl">
                  Peran <strong>keuangan-supervisor</strong> hanya dapat melihat (read-only).
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Variabel Tag yang Tersedia (Klik untuk Menyisipkan):
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {templatePlaceholders.map((p) => (
                    <button
                      key={p.tag}
                      type="button"
                      disabled={!canManage}
                      onClick={() => insertPlaceholder(p.tag)}
                      title={p.desc}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border transition-colors ${
                        canManage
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
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-semibold text-gray-700 dark:text-gray-300">Teks Format Template</label>
                    {canManage && (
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
                    rows={12}
                    value={templateText}
                    readOnly={!canManage}
                    onChange={(e) => setTemplateText(e.target.value)}
                    className={`w-full p-3 rounded-xl border font-sans text-xs leading-relaxed focus:outline-none ${
                      canManage
                        ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-400 cursor-not-allowed'
                    }`}
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-semibold text-gray-700 dark:text-gray-300">Pratinjau Live Pesan WhatsApp</label>
                    <button
                      type="button"
                      onClick={() => setShowPreview(!showPreview)}
                      className="text-[11px] text-gray-500 hover:text-primary flex items-center gap-1"
                    >
                      {showPreview ? <EyeOff size={11} /> : <Eye size={11} />}
                      {showPreview ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                  <div className="bg-[#e5ddd5] dark:bg-gray-900/80 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 min-h-[240px]">
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none shadow-xs text-xs text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed font-sans">
                      {renderPreview(templateText) || 'Pratinjau pesan kosong.'}
                      <div className="text-[10px] text-gray-400 text-right mt-1.5 flex items-center justify-end gap-1">
                        <span>16/11/2026</span>
                        <Check size={12} className="text-blue-500" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="updatePendingKategori"
                    checked={updatePending}
                    onChange={(e) => setUpdatePending(e.target.checked)}
                    className="size-4 rounded text-primary focus:ring-primary/20 border-gray-300 dark:border-gray-600 cursor-pointer"
                  />
                  <label htmlFor="updatePendingKategori" className="text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                    Terapkan format baru ini ke data kategori ini yang masih <strong>Belum Terkirim</strong>.
                  </label>
                </div>
              )}

              <div className="flex justify-end items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsTemplateOpen(false)}>
                  {canManage ? 'Batal' : 'Tutup'}
                </Button>
                {canManage && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={templateSaving}
                    onClick={handleSaveTemplate}
                    className="flex items-center gap-1.5"
                  >
                    {templateSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    <span>{templateSaving ? 'Menyimpan...' : 'Simpan Template'}</span>
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>
    </Layout>
  );
};

export default KeuanganKategori;
