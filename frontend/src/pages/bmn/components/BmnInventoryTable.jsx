import React, { useRef, useEffect } from 'react';
import {
  Laptop,
  Camera,
  Layers,
  Search,
  FileText,
  Info,
  QrCode,
  Pencil,
  Trash2,
  ClipboardCheck,
  X,
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';

const KONDISI_BADGE_MAP = {
  Baik: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Rusak Ringan': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  'Rusak Berat': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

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

const isDisposedAsset = (item) => {
  if (!item) return false;
  if (item.tanggal_penghapusan) return true;
  const status = String(item.status_penggunaan || '').toLowerCase();
  return status.includes('dihapuskan') || status.includes('dimusnahkan');
};

const BmnInventoryTable = ({
  activeTab,
  onTabChange,
  summary = {},
  items = [],
  pagination = {},
  search = '',
  onSearchChange,
  filterKondisi = '',
  onKondisiChange,
  onPageChange,
  selectedIds = [],
  onSelectionChange,
  isSuperadmin = false,
  onViewDetail,
  onOpenTracking,
  onOpenQr,
  onOpenBatchQr,
  onEdit,
  onDelete,
}) => {
  const selectAllRef = useRef(null);

  const safeCurrentPage = Math.max(1, Number(pagination?.currentPage) || 1);
  const safePerPage = Math.max(1, Number(pagination?.perPage) || 10);
  const safeTotal = Math.max(0, Number(pagination?.total) || 0);
  const safeLastPage = Math.max(1, Number(pagination?.lastPage) || 1);

  const selectedOnPageCount = items.filter((it) => selectedIds.includes(it.id)).length;
  const allChecked = items.length > 0 && selectedOnPageCount === items.length;
  const someChecked = selectedOnPageCount > 0 && !allChecked;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someChecked;
    }
  }, [someChecked]);

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allChecked) {
      onSelectionChange(selectedIds.filter((id) => !items.some((it) => it.id === id)));
    } else {
      const merged = Array.from(new Set([...selectedIds, ...items.map((it) => it.id)]));
      onSelectionChange(merged);
    }
  };

  const toggleOne = (id) => {
    if (!onSelectionChange) return;
    onSelectionChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id]
    );
  };

  // Sinkron dengan BmnBarangService::getSummary(): total_tik & total_non_tik mengikuti cakupan satker + tahun
  const hasCategoryCounters =
    summary?.total_tik !== undefined && summary?.total_non_tik !== undefined;
  const totalSemuaCount = hasCategoryCounters
    ? (Number(summary.total_tik) || 0) + (Number(summary.total_non_tik) || 0)
    : Number(summary?.total_barang) || 0;

  const totalCols = activeTab === 'tik' ? 16 : activeTab === 'non_tik' ? 18 : 15;
  const startRow = items.length > 0 ? (safeCurrentPage - 1) * safePerPage + 1 : 0;
  const endRow = items.length > 0 ? Math.min(safeCurrentPage * safePerPage, safeTotal) : 0;

  return (
    <Card className="p-5 space-y-4">
      {/* Segmented Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
        {[
          {
            key: 'tik',
            label: '1. Khusus TIK (Laptop, Note Book dan External)',
            count: Number(summary?.total_tik) || 0,
            icon: <Laptop size={14} />,
          },
          {
            key: 'non_tik',
            label: '2. Non-TIK (Camera dan Video Conference)',
            count: Number(summary?.total_non_tik) || 0,
            icon: <Camera size={14} />,
          },
          {
            key: 'all',
            label: 'Semua Data BMN',
            count: totalSemuaCount,
            icon: <Layers size={14} />,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.key
                ? 'bg-primary text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span
              className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === tab.key
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Table Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari nama barang, NUP, kode, QR, BAST, lokasi..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                title="Bersihkan pencarian"
                aria-label="Bersihkan pencarian"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="w-44">
            <Select
              value={filterKondisi}
              onChange={(e) => onKondisiChange(e.target.value)}
              className="w-full h-10 text-sm rounded-xl"
            >
              <option value="">Semua Kondisi</option>
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </Select>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenBatchQr}
                className="h-10 px-3.5 rounded-xl flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300"
              >
                <QrCode size={15} />
                <span>Cetak {selectedIds.length} Label QR</span>
              </Button>
              {onSelectionChange && (
                <button
                  type="button"
                  onClick={() => onSelectionChange([])}
                  className="h-10 px-2.5 rounded-xl text-xs font-medium text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                  title="Batal pilih semua"
                >
                  Batal
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 shrink-0">
          <span className="font-medium">Total Terfilter:</span>
          <span className="font-bold text-gray-900 dark:text-white px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            {safeTotal} Unit
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-9 text-center">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  disabled={items.length === 0}
                  className="rounded border-gray-300 cursor-pointer disabled:cursor-not-allowed"
                  title="Pilih semua di halaman ini"
                  aria-label="Pilih semua di halaman ini"
                />
              </TableHeaderCell>
              <TableHeaderCell className="w-12 text-center">NO</TableHeaderCell>
              <TableHeaderCell>JENIS BMN</TableHeaderCell>
              <TableHeaderCell>KODE SATKER</TableHeaderCell>
              <TableHeaderCell>NAMA SATKER</TableHeaderCell>
              <TableHeaderCell>KODE BARANG</TableHeaderCell>
              <TableHeaderCell>NUP</TableHeaderCell>
              <TableHeaderCell className="min-w-[180px]">NAMA BARANG</TableHeaderCell>
              <TableHeaderCell>MERK</TableHeaderCell>
              {activeTab === 'tik' && <TableHeaderCell>TIPE</TableHeaderCell>}
              <TableHeaderCell className="text-center">KONDISI</TableHeaderCell>
              <TableHeaderCell>TANGGAL PEROLEHAN</TableHeaderCell>
              <TableHeaderCell className="text-right">NILAI PEROLEHAN</TableHeaderCell>
              {activeTab === 'non_tik' && (
                <>
                  <TableHeaderCell>STATUS PENGGUNAAN</TableHeaderCell>
                  <TableHeaderCell>NO PSP</TableHeaderCell>
                  <TableHeaderCell>TANGGAL PSP</TableHeaderCell>
                </>
              )}
              <TableHeaderCell>{activeTab === 'non_tik' ? 'NAMA PENGGUNA' : 'NAMA PEMEGANG'}</TableHeaderCell>
              <TableHeaderCell className="text-center">BAST</TableHeaderCell>
              <TableHeaderCell className="text-center">AKSI</TableHeaderCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={totalCols} className="h-36 text-center text-gray-500 dark:text-gray-400">
                  Tidak ada data ditemukan
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, idx) => {
                const rowNumber = (safeCurrentPage - 1) * safePerPage + idx + 1;
                const disposed = isDisposedAsset(item);
                const namaSatker = item.nama_satker || item.satuan_kerja?.nama || '-';
                const namaPemegang =
                  item.nama_pemegang || item.pegawai?.nama_lengkap || item.nama_pengguna || '-';
                const bastUrl = item.bast_url || item.bast_file_url || null;
                const kondisiBadgeClass =
                  KONDISI_BADGE_MAP[item.kondisi] ||
                  'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';

                return (
                  <TableRow
                    key={item.id}
                    className={`hover:bg-gray-50/70 dark:hover:bg-gray-800/50 ${
                      disposed ? 'opacity-70 bg-rose-50/25 dark:bg-rose-950/10' : ''
                    }`}
                  >
                    <TableCell className="text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleOne(item.id)}
                        className="rounded border-gray-300 cursor-pointer"
                        aria-label={`Pilih ${item.nama_barang}`}
                      />
                    </TableCell>
                    <TableCell className="text-center text-xs font-medium text-gray-500">{rowNumber}</TableCell>
                    <TableCell className="text-xs font-medium text-gray-800 dark:text-gray-200">
                      {item.jenis_bmn || '-'}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-gray-600 dark:text-gray-300">
                      {item.satuan_kerja_kode || '-'}
                    </TableCell>
                    <TableCell className="text-xs text-gray-700 dark:text-gray-300">{namaSatker}</TableCell>
                    <TableCell className="text-xs font-mono font-semibold text-primary">
                      {item.kode_barang}
                    </TableCell>
                    <TableCell className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200">
                      {item.nup}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-gray-900 dark:text-white">{item.nama_barang}</div>
                      {disposed && (
                        <span className="inline-flex mt-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/50 px-1.5 py-0.5 rounded">
                          Dihapuskan
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-gray-700 dark:text-gray-300">{item.merk || '-'}</TableCell>
                    {activeTab === 'tik' && (
                      <TableCell className="text-xs text-gray-600 dark:text-gray-400">{item.tipe || '-'}</TableCell>
                    )}
                    <TableCell className="text-center">
                      <span
                        className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${kondisiBadgeClass}`}
                      >
                        {item.kondisi || '-'}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      {formatDateIndo(item.tanggal_perolehan)}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-gray-900 dark:text-white whitespace-nowrap">
                      {formatRupiah(item.nilai_perolehan)}
                    </TableCell>
                    {activeTab === 'non_tik' && (
                      <>
                        <TableCell className="text-xs text-gray-600 dark:text-gray-400">
                          {item.status_penggunaan || '-'}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-gray-600 dark:text-gray-400">
                          {item.no_psp || '-'}
                        </TableCell>
                        <TableCell className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          {formatDateIndo(item.tanggal_psp)}
                        </TableCell>
                      </>
                    )}
                    <TableCell className="text-xs">
                      <div
                        className="font-medium text-gray-800 dark:text-gray-200"
                        title={item.pegawai_nip_baru ? `NIP: ${item.pegawai_nip_baru}` : undefined}
                      >
                        {namaPemegang}
                      </div>
                      {item.lokasi_ruangan && (
                        <div className="text-[11px] text-gray-400 truncate max-w-[160px]" title={item.lokasi_ruangan}>
                          {item.lokasi_ruangan}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {bastUrl ? (
                        <a
                          href={bastUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={item.bast_nomor ? `No. BAST: ${item.bast_nomor}` : 'Lihat Berkas BAST'}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium bg-primary/10 px-2 py-0.5 rounded whitespace-nowrap"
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
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewDetail?.(item)}
                          title="Detail & Riwayat Tracking"
                          aria-label="Detail & Riwayat Tracking"
                          className="size-7 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center cursor-pointer"
                        >
                          <Info size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTracking?.(item)}
                          title="Catat Kondisi / Mutasi Pemegang"
                          aria-label="Catat Kondisi / Mutasi Pemegang"
                          className="size-7 rounded-lg text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 flex items-center justify-center cursor-pointer"
                        >
                          <ClipboardCheck size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenQr?.(item)}
                          title="Cetak Label QR Stiker"
                          aria-label="Cetak Label QR Stiker"
                          className="size-7 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 flex items-center justify-center cursor-pointer"
                        >
                          <QrCode size={15} />
                        </button>
                        {isSuperadmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEdit?.(item)}
                              title="Edit Aset"
                              aria-label="Edit Aset"
                              className="size-7 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 flex items-center justify-center cursor-pointer"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete?.(item)}
                              title="Hapus Aset"
                              aria-label="Hapus Aset"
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

      {/* Footer Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
        <div>
          Menampilkan {startRow} sampai {endRow} dari {safeTotal} data
        </div>
        <Pagination currentPage={safeCurrentPage} totalPages={safeLastPage} onPageChange={onPageChange} />
      </div>
    </Card>
  );
};

export default BmnInventoryTable;