import React, { useRef } from 'react';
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
  FileCheck2,
  X,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { useAuth } from '../../contexts/AuthContext';
import useBmnPengajuan from '../../hooks/useBmnPengajuan';
import BmnPengajuanFormModal from './components/BmnPengajuanFormModal';
import { BmnPengajuanApprovalModal, BmnPengajuanDetailModal } from './components/BmnPengajuanModals';

export const JENIS_PENGAJUAN_LABELS = {
  peminjaman: 'Peminjaman Sementara',
  penyerahan: 'Penyerahan (BAST)',
  pemeliharaan: 'Pemeliharaan / Perbaikan',
  pengadaan_baru: 'Usulan Pengadaan Baru',
  penghapusan: 'Penghapusan / Pemusnahan Rusak Berat',
};

export const STATUS_LABELS = {
  draf: 'Draft',
  menunggu_persetujuan: 'Menunggu Persetujuan',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  selesai: 'Selesai',
};

const getTodayWibDate = () => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const raw = String(dateStr);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    const utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return utcNoon.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    });
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime())
    ? raw
    : d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
      });
};

const BmnPengajuan = () => {
  const { user } = useAuth();
  const { yearOptions } = useFilterTahunOptions();
  const fileInputRef = useRef(null);
  const p = useBmnPengajuan(user);

  const items = p.items || [];
  const summary = p.summary || {};
  const satuanKerjaList = p.satuanKerjaList || [];
  const safeCurrentPage = Math.max(1, Number(p.pagination?.currentPage) || 1);
  const safePerPage = Math.max(1, Number(p.pagination?.perPage) || 10);
  const safeTotal = Math.max(0, Number(p.pagination?.total) || 0);
  const safeLastPage = Math.max(1, Number(p.pagination?.lastPage) || 1);
  const startRow = items.length > 0 ? (safeCurrentPage - 1) * safePerPage + 1 : 0;
  const endRow = items.length > 0 ? Math.min(safeCurrentPage * safePerPage, safeTotal) : 0;
  const todayWib = getTodayWibDate();

  const normalizedYearOptions = (yearOptions || [String(new Date().getFullYear())]).map((opt) =>
    typeof opt === 'object' && opt !== null
      ? { value: String(opt.value), label: String(opt.label) }
      : { value: String(opt), label: String(opt) }
  );

  const statusTabs = [
    { key: '', label: 'Semua', count: Number(summary.total) || 0, icon: <Layers size={14} />, active: 'bg-primary text-white shadow-xs' },
    { key: 'draf', label: 'Draft', count: Number(summary.draf) || 0, icon: <Pencil size={14} />, active: 'bg-slate-700 text-white shadow-xs' },
    { key: 'menunggu_persetujuan', label: 'Menunggu Verifikasi', count: Number(summary.menunggu_persetujuan) || 0, icon: <Clock size={14} />, active: 'bg-blue-600 text-white shadow-xs' },
    { key: 'disetujui', label: 'Disetujui', count: Number(summary.disetujui) || 0, icon: <ShieldCheck size={14} />, active: 'bg-emerald-600 text-white shadow-xs' },
    { key: 'ditolak', label: 'Ditolak', count: Number(summary.ditolak) || 0, icon: <AlertCircle size={14} />, active: 'bg-red-600 text-white shadow-xs' },
    { key: 'selesai', label: 'Selesai', count: Number(summary.selesai) || 0, icon: <FileCheck size={14} />, active: 'bg-indigo-600 text-white shadow-xs' },
  ];

  return (
    <Layout>
      <PageLoading visible={p.loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<FileText size={22} />}
          title="Pengajuan & Pemusnahan BMN"
          subtitle="Kelola permohonan peminjaman, penyerahan BAST, pemeliharaan, pengadaan, dan penghapusan BMN rusak berat."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'BMN', to: '#' },
            { label: 'Pengajuan', to: '/bmn/pengajuan' },
          ]}
        />

        <Card className="p-5">
          {/* Segmented Status Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
            {statusTabs.map((tab) => {
              const isActive = p.filterStatus === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => {
                    p.setFilterStatus(tab.key);
                    p.setCurrentPage(1);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? tab.active
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari nomor, pemohon, barang..."
                  value={p.search}
                  onChange={(e) => {
                    p.setSearch(e.target.value);
                    p.setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {p.search && (
                  <button
                    type="button"
                    onClick={() => {
                      p.setSearch('');
                      p.setCurrentPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    title="Bersihkan pencarian"
                    aria-label="Bersihkan pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="w-48">
                <Select
                  value={p.filterSatker}
                  onChange={(e) => {
                    p.setFilterSatker(e.target.value);
                    p.setCurrentPage(1);
                  }}
                  disabled={summary.meta?.can_filter_satker === false}
                  className="w-full h-10 text-sm rounded-xl disabled:bg-gray-100 disabled:opacity-85"
                >
                  <option value="">Semua Satuan Kerja</option>
                  {satuanKerjaList.map((s) => (
                    <option key={s.kode} value={s.kode}>
                      [{s.kode}] {s.nama}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="w-48">
                <Select
                  value={p.filterJenis}
                  onChange={(e) => {
                    p.setFilterJenis(e.target.value);
                    p.setCurrentPage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Jenis Layanan</option>
                  {Object.entries(JENIS_PENGAJUAN_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="w-32">
                <Select
                  value={p.filterTahun}
                  onChange={(e) => {
                    p.setFilterTahun(e.target.value);
                    p.setCurrentPage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Tahun</option>
                  {normalizedYearOptions
                    .filter((opt) => opt.value !== '')
                    .map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                type="file"
                ref={fileInputRef}
                accept=".xlsx,.xls,.csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) p.handleImportFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />

              <Button
                variant="primary"
                onClick={() => {
                  p.setEditingItem(null);
                  p.setFormErrors({});
                  p.setIsFormModalOpen(true);
                }}
                className="flex items-center gap-1.5 h-10 px-4 rounded-xl shadow-xs"
              >
                <Plus size={16} />
                <span>Tambah</span>
              </Button>

              <ActionDropdown
                label="Aksi Lainnya"
                items={[
                  { label: 'Unduh Template Excel', icon: <Download size={14} />, onClick: p.handleDownloadTemplate },
                  { label: 'Import Data Excel', icon: <Upload size={14} />, onClick: () => fileInputRef.current?.click() },
                  { divider: true },
                  { label: 'Muat Ulang', icon: <RefreshCw size={14} />, onClick: p.refreshAll },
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
                  <TableHeaderCell>TANGGAL DIBUAT</TableHeaderCell>
                  <TableHeaderCell className="text-center">STATUS</TableHeaderCell>
                  <TableHeaderCell className="text-center">AKSI</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-36 text-center text-gray-500">
                      Tidak ada data ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, idx) => {
                    const rowNum = (safeCurrentPage - 1) * safePerPage + idx + 1;
                    const isOverdue =
                      item.status === 'disetujui' &&
                      item.jenis_pengajuan === 'peminjaman' &&
                      item.tanggal_selesai &&
                      String(item.tanggal_selesai).slice(0, 10) < todayWib;
                    const satkerName = item.nama_satker || item.satuan_kerja?.nama || '';
                    const satkerLabel = item.satuan_kerja_kode
                      ? `[${item.satuan_kerja_kode}]${satkerName ? ` ${satkerName}` : ''}`
                      : satkerName || '-';
                    const unitCount = Array.isArray(item.daftar_barang_ids) && item.daftar_barang_ids.length > 0
                      ? item.daftar_barang_ids.length
                      : Number(item.jumlah) || 1;

                    return (
                      <TableRow key={item.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                        <TableCell className="text-center text-xs font-medium text-gray-500">{rowNum}</TableCell>
                        <TableCell className="text-xs">
                          <div className="font-mono font-semibold text-primary">{item.nomor_pengajuan}</div>
                          {item.bast_nomor && (
                            <div className="text-[10px] font-mono text-gray-500 mt-0.5">BAST: {item.bast_nomor}</div>
                          )}
                          {item.nomor_sk_penghapusan && (
                            <div className="text-[10px] font-mono text-rose-500 mt-0.5">
                              SK: {item.nomor_sk_penghapusan}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span
                            className={`font-medium ${
                              item.jenis_pengajuan === 'penghapusan'
                                ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                : 'text-gray-800 dark:text-gray-200'
                            }`}
                          >
                            {JENIS_PENGAJUAN_LABELS[item.jenis_pengajuan] || item.jenis_pengajuan}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="flex flex-col">
                            <span className="font-semibold text-gray-900 dark:text-white">{item.nama_barang}</span>
                            <span className="text-[11px] text-gray-400">
                              {item.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'}
                              {item.merk_tipe ? ` • ${item.merk_tipe}` : ''}
                              {unitCount > 1 ? ` • ${unitCount} unit` : ''}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-800 dark:text-gray-200">{item.pemohon_nama}</span>
                            <span className="text-[11px] text-gray-400">{satkerLabel}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          <div>{formatDateIndo(item.created_at)}</div>
                          {item.jenis_pengajuan === 'peminjaman' && item.tanggal_selesai && (
                            <div
                              className={`text-[10px] mt-0.5 ${
                                isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-gray-400'
                              }`}
                            >
                              Kembali: {formatDateIndo(item.tanggal_selesai)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                                item.status === 'disetujui'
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
                              <span className="text-[10px] font-bold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/60 px-2 py-0.5 rounded-full border border-red-200 dark:border-red-900 whitespace-nowrap">
                                Lewat Jatuh Tempo
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => p.handleOpenDetail(item)}
                              title="Lihat Detail"
                              aria-label="Lihat Detail"
                              className="size-7 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center cursor-pointer"
                            >
                              <Info size={15} />
                            </button>

                            {(item.status === 'disetujui' || item.status === 'selesai') && (
                              <button
                                type="button"
                                onClick={() => p.handleDownloadBastPdf(item)}
                                title="Unduh PDF BAST / Berita Acara"
                                aria-label="Unduh PDF BAST / Berita Acara"
                                className="size-7 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 flex items-center justify-center cursor-pointer"
                              >
                                <FileCheck2 size={15} />
                              </button>
                            )}

                            {item.status === 'menunggu_persetujuan' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    p.setSelectedItem(item);
                                    p.setApprovalAction('approve');
                                    p.setIsApprovalModalOpen(true);
                                  }}
                                  title="Setujui"
                                  aria-label="Setujui"
                                  className="size-7 rounded-lg text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 flex items-center justify-center cursor-pointer"
                                >
                                  <CheckCircle2 size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    p.setSelectedItem(item);
                                    p.setApprovalAction('reject');
                                    p.setIsApprovalModalOpen(true);
                                  }}
                                  title="Tolak"
                                  aria-label="Tolak"
                                  className="size-7 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center cursor-pointer"
                                >
                                  <XCircle size={15} />
                                </button>
                              </>
                            )}

                            {item.status === 'disetujui' && (
                              <button
                                type="button"
                                onClick={() => p.handleComplete(item)}
                                title="Tandai Selesai"
                                aria-label="Tandai Selesai"
                                className="size-7 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 flex items-center justify-center cursor-pointer"
                              >
                                <Check size={15} />
                              </button>
                            )}

                            {(item.status === 'draf' || item.status === 'menunggu_persetujuan') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    p.setEditingItem(item);
                                    p.setFormErrors({});
                                    p.setIsFormModalOpen(true);
                                  }}
                                  title="Edit"
                                  aria-label="Edit"
                                  className="size-7 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 flex items-center justify-center cursor-pointer"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => p.handleDelete(item)}
                                  title="Hapus"
                                  aria-label="Hapus"
                                  className="size-7 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center cursor-pointer"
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

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800 mt-4 text-xs text-gray-500 dark:text-gray-400">
            <div>
              Menampilkan {startRow} sampai {endRow} dari {safeTotal} data
            </div>
            <Pagination currentPage={safeCurrentPage} totalPages={safeLastPage} onPageChange={p.setCurrentPage} />
          </div>
        </Card>
      </div>

      <BmnPengajuanFormModal
        isOpen={p.isFormModalOpen}
        onClose={() => !p.isSubmitting && p.setIsFormModalOpen(false)}
        editingItem={p.editingItem}
        user={user}
        satuanKerjaList={satuanKerjaList}
        registeredBarangs={p.registeredBarangs || []}
        isSubmitting={p.isSubmitting}
        errors={p.formErrors}
        onSubmit={p.handleSavePengajuan}
      />

      <BmnPengajuanApprovalModal
        isOpen={p.isApprovalModalOpen}
        onClose={() => !p.isSubmitting && p.setIsApprovalModalOpen(false)}
        item={p.selectedItem}
        action={p.approvalAction}
        isSubmitting={p.isSubmitting}
        onSubmit={p.handleProcessApproval}
      />

      <BmnPengajuanDetailModal
        isOpen={p.isDetailModalOpen}
        onClose={() => p.setIsDetailModalOpen(false)}
        item={p.selectedItem}
        onDownloadPdf={() => p.selectedItem && p.handleDownloadBastPdf(p.selectedItem)}
      />
    </Layout>
  );
};

export default BmnPengajuan;