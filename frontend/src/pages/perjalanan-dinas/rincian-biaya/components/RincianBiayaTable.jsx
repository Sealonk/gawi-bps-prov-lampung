import React from 'react';
import { Pencil, Info, FileText, Users } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import PdfIcon from '../../../../components/ui/PdfIcon';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../../components/ui/Table';
import { formatCurrencyID } from '../../../../lib/dateUtils';

const STATUS_BADGE = {
  draft: { label: 'Draft', className: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200' },
  create: { label: 'Draft', className: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200' },
  submitted: { label: 'Menunggu Verifikasi', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  submit: { label: 'Menunggu Verifikasi', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  verified: { label: 'Disetujui', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  approved: { label: 'Disetujui', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  approve: { label: 'Disetujui', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  reject: { label: 'Perlu Revisi', className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  rejected: { label: 'Perlu Revisi', className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  finish: { label: 'Selesai', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
  finished: { label: 'Selesai', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
  selesai: { label: 'Selesai', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
};

const resolveStatusBadge = (item) => {
  const key = String(item.status_laporan || item.workflow_status || '').toLowerCase().trim();
  return STATUS_BADGE[key] || {
    label: item.status_laporan || item.workflow_status || '-',
    className: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
  };
};

export const RincianBiayaTable = ({
  data,
  loading,
  pagination,
  onNavigateView,
  onNavigateDetail,
  onDownloadWord,
  onOpenSpdModal,
  onOpenPelaksanaModal,
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
            <TableHeaderCell>Nomor Surat Tugas & Judul</TableHeaderCell>
            <TableHeaderCell>Satuan Kerja</TableHeaderCell>
            <TableHeaderCell className="text-center">Pelaksana</TableHeaderCell>
            <TableHeaderCell className="text-right">Total Biaya</TableHeaderCell>
            <TableHeaderCell className="text-center">Status</TableHeaderCell>
            <TableHeaderCell className="text-center">Aksi</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index} className="animate-pulse">
                <TableCell className="text-center"><div className="h-4 w-6 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></TableCell>
                <TableCell><div className="h-4 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-1" /><div className="h-3 w-32 bg-gray-100 dark:bg-gray-700 rounded" /></TableCell>
                <TableCell><div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" /></TableCell>
                <TableCell className="text-center"><div className="h-5 w-20 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto" /></TableCell>
                <TableCell className="text-right"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded ml-auto" /></TableCell>
                <TableCell className="text-center"><div className="h-5 w-20 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto" /></TableCell>
                <TableCell className="text-center"><div className="h-6 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></TableCell>
              </TableRow>
            ))
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                Tidak ada data rincian biaya ditemukan
              </TableCell>
            </TableRow>
          ) : (
            data.map((item, index) => {
              const rowId = item.id ?? item.laporan_id ?? index;
              const detailKey = item.slug || item.id || item.laporan_id;
              const totalAmount = item.total_biaya ?? item.biaya_total ?? 0;
              const badge = resolveStatusBadge(item);
              const pelaksanaList = Array.isArray(item.pelaksana_details)
                ? item.pelaksana_details
                : Array.isArray(item.pelaksana)
                  ? item.pelaksana
                  : [];
              const pelaksanaCount = pelaksanaList.length;
              const pelaksanaTooltip = Array.isArray(item.pelaksana) && item.pelaksana.length > 0
                ? item.pelaksana.join(', ')
                : `${pelaksanaCount} Pelaksana`;

              return (
                <TableRow key={rowId} className="hover:bg-gray-50/80 dark:hover:bg-gray-700/50">
                  <TableCell className="text-center text-gray-500">
                    {(pagination.page - 1) * pagination.limit + index + 1}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {item.nomor_surat_tugas || item.nomor_surat || item.surat_tugas?.no_surat || '-'}
                    </div>
                    <div className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                      {item.judul_kegiatan || item.tujuan_kegiatan || item.surat_tugas?.judul || '-'}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-gray-600 dark:text-gray-300">
                    {item.satuan_kerja?.nama || item.satuan_kerja_kode || '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    {pelaksanaCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => onOpenPelaksanaModal?.(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap bg-blue-100 text-blue-800 hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-900/70 transition-colors cursor-pointer"
                        title="Klik untuk melihat daftar pelaksana"
                      >
                        <Users size={12} />
                        <span>{pelaksanaCount} Pelaksana</span>
                      </button>
                    ) : (
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                        title={pelaksanaTooltip}
                      >
                        0 Pelaksana
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium text-emerald-600 dark:text-emerald-400">
                    {formatCurrencyID(totalAmount)}
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${badge.className}`}>
                      {badge.label}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        intent="view"
                        onClick={() => onNavigateView?.(detailKey)}
                        title="Lihat Detail Rincian Biaya"
                        aria-label="Lihat Detail Rincian Biaya"
                      >
                        <Info size={20} />
                      </Button>
                      <Button
                        intent="edit"
                        onClick={() => onNavigateDetail(detailKey)}
                        title="Kelola & Hitung Rincian Biaya"
                        aria-label="Kelola & Hitung Rincian Biaya"
                      >
                        <Pencil size={20} />
                      </Button>
                      <Button
                        intent="view"
                        onClick={() => onOpenSpdModal(item)}
                        title="Input SPD & Generate PDF Rincian Biaya"
                        aria-label="Input SPD & Generate PDF Rincian Biaya"
                      >
                        <PdfIcon width={20} height={20} />
                      </Button>
                      <Button
                        intent="submit"
                        onClick={() => onDownloadWord(item)}
                        title="Unduh Kwitansi Word"
                        aria-label="Unduh Kwitansi Word"
                      >
                        <FileText size={20} className="text-blue-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};
