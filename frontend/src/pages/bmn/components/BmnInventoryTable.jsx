import React from 'react';
import { Laptop, Camera, Layers, Search, FileText, Info, QrCode, Pencil, Trash2, ClipboardCheck } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(val) || 0);

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const BmnInventoryTable = ({
  activeTab,
  onTabChange,
  summary,
  items,
  pagination,
  search,
  onSearchChange,
  filterKondisi,
  onKondisiChange,
  onPageChange,
  selectedIds,
  onSelectionChange,
  isSuperadmin,
  onViewDetail,
  onOpenTracking,
  onOpenQr,
  onOpenBatchQr,
  onEdit,
  onDelete,
}) => {
  const allChecked = items.length > 0 && items.every((it) => selectedIds.includes(it.id));

  const toggleAll = () => {
    if (allChecked) {
      onSelectionChange(selectedIds.filter((id) => !items.some((it) => it.id === id)));
    } else {
      const merged = Array.from(new Set([...selectedIds, ...items.map((it) => it.id)]));
      onSelectionChange(merged);
    }
  };

  const toggleOne = (id) => {
    onSelectionChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  };

  return (
    <Card className="p-5 space-y-4">
      {/* Segmented Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
        {[
          { key: 'tik', label: '1. Khusus TIK (Laptop, Note Book dan External)', count: summary.total_tik, icon: <Laptop size={14} /> },
          { key: 'non_tik', label: '2. Non-TIK (Camera dan Video Conference)', count: summary.total_non_tik, icon: <Camera size={14} /> },
          { key: 'all', label: 'Semua Data BMN', count: summary.total_barang, icon: <Layers size={14} /> },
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
            <span className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>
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
              placeholder="Cari nama barang, NUP, kode, merk..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="w-44">
            <Select value={filterKondisi} onChange={(e) => onKondisiChange(e.target.value)} className="w-full h-10 text-sm rounded-xl">
              <option value="">Semua Kondisi</option>
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </Select>
          </div>

          {selectedIds.length > 0 && (
            <Button variant="secondary" size="sm" onClick={onOpenBatchQr} className="h-10 px-3.5 rounded-xl flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
              <QrCode size={15} />
              <span>Cetak {selectedIds.length} Label QR</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 shrink-0">
          <span className="font-medium">Total Terfilter:</span>
          <span className="font-bold text-gray-900 dark:text-white px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            {pagination.total} Unit
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-9 text-center">
                <input type="checkbox" checked={allChecked} onChange={toggleAll} className="rounded border-gray-300" title="Pilih semua di halaman ini" />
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
                <TableCell colSpan={activeTab === 'non_tik' ? 18 : 16} className="h-36 text-center text-gray-500 dark:text-gray-400">
                  Tidak ada data ditemukan
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, idx) => {
                const rowNumber = (pagination.currentPage - 1) * pagination.perPage + idx + 1;
                return (
                  <TableRow key={item.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                    <TableCell className="text-center">
                      <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleOne(item.id)} className="rounded border-gray-300" />
                    </TableCell>
                    <TableCell className="text-center text-xs font-medium text-gray-500">{rowNumber}</TableCell>
                    <TableCell className="text-xs font-medium text-gray-800 dark:text-gray-200">{item.jenis_bmn}</TableCell>
                    <TableCell className="text-xs font-mono text-gray-600 dark:text-gray-300">{item.satuan_kerja_kode || '-'}</TableCell>
                    <TableCell className="text-xs text-gray-700 dark:text-gray-300">{item.nama_satker || '-'}</TableCell>
                    <TableCell className="text-xs font-mono font-semibold text-primary">{item.kode_barang}</TableCell>
                    <TableCell className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200">{item.nup}</TableCell>
                    <TableCell className="text-xs font-semibold text-gray-900 dark:text-white">{item.nama_barang}</TableCell>
                    <TableCell className="text-xs text-gray-700 dark:text-gray-300">{item.merk || '-'}</TableCell>
                    {activeTab === 'tik' && <TableCell className="text-xs text-gray-600 dark:text-gray-400">{item.tipe || '-'}</TableCell>}
                    <TableCell className="text-center">
                      <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        item.kondisi === 'Baik'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                          : item.kondisi === 'Rusak Ringan'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                      }`}>
                        {item.kondisi}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-gray-600 dark:text-gray-400">{formatDateIndo(item.tanggal_perolehan)}</TableCell>
                    <TableCell className="text-right text-xs font-semibold text-gray-900 dark:text-white">{formatRupiah(item.nilai_perolehan)}</TableCell>
                    {activeTab === 'non_tik' && (
                      <>
                        <TableCell className="text-xs text-gray-600 dark:text-gray-400">{item.status_penggunaan || '-'}</TableCell>
                        <TableCell className="text-xs font-mono text-gray-600 dark:text-gray-400">{item.no_psp || '-'}</TableCell>
                        <TableCell className="text-xs text-gray-600 dark:text-gray-400">{formatDateIndo(item.tanggal_psp)}</TableCell>
                      </>
                    )}
                    <TableCell className="text-xs font-medium text-gray-800 dark:text-gray-200">{item.nama_pemegang || item.nama_pengguna || '-'}</TableCell>
                    <TableCell className="text-center">
                      {item.bast_url ? (
                        <a href={item.bast_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium bg-primary/10 px-2 py-0.5 rounded">
                          <FileText size={12} /><span>Berkas</span>
                        </a>
                      ) : item.bast_nomor ? (
                        <span className="text-xs font-mono text-gray-600 dark:text-gray-400">{item.bast_nomor}</span>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button type="button" onClick={() => onViewDetail(item)} title="Detail & Riwayat Tracking" className="size-7 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center">
                          <Info size={15} />
                        </button>
                        <button type="button" onClick={() => onOpenTracking(item)} title="Catat Kondisi / Mutasi Pemegang" className="size-7 rounded-lg text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 flex items-center justify-center">
                          <ClipboardCheck size={15} />
                        </button>
                        <button type="button" onClick={() => onOpenQr(item)} title="Cetak Label QR Stiker" className="size-7 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 flex items-center justify-center">
                          <QrCode size={15} />
                        </button>
                        {isSuperadmin && (
                          <>
                            <button type="button" onClick={() => onEdit(item)} title="Edit Aset" className="size-7 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 flex items-center justify-center">
                              <Pencil size={15} />
                            </button>
                            <button type="button" onClick={() => onDelete(item)} title="Hapus Aset" className="size-7 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center">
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
          Menampilkan {items.length > 0 ? (pagination.currentPage - 1) * pagination.perPage + 1 : 0} sampai{' '}
          {Math.min(pagination.currentPage * pagination.perPage, pagination.total)} dari {pagination.total} data
        </div>
        <Pagination currentPage={pagination.currentPage} totalPages={pagination.lastPage} onPageChange={onPageChange} />
      </div>
    </Card>
  );
};

export default BmnInventoryTable;