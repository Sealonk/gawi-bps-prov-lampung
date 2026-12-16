import React from 'react';
import { Info, Pencil, FileText, Upload } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import PdfIcon from '../../../../components/ui/PdfIcon';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../../components/ui/Table';
import { formatDateRange } from '../../../../lib/dateUtils';
import { checkRole } from '../../../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../../../constants/roles';

const getStatusMeta = (status) => {
  const s = (status || '').toLowerCase().trim();
  if (s === 'create' || s === 'draft') return { label: 'Draft', className: 'bg-slate-100 text-slate-800' };
  if (s === 'submit' || s === 'diajukan') return { label: 'Diajukan', className: 'bg-blue-100 text-blue-800' };
  if (s === 'approve' || s === 'disetujui') return { label: 'Disetujui', className: 'bg-emerald-100 text-emerald-800' };
  if (s === 'reject' || s === 'ditolak') return { label: 'Perlu Revisi', className: 'bg-red-100 text-red-800' };
  if (s === 'finish' || s === 'selesai') return { label: 'Selesai', className: 'bg-indigo-100 text-indigo-800' };
  return { label: status || '-', className: 'bg-gray-100 text-gray-800' };
};

/**
 * LaporanTable Component
 * 
 * Tabel daftar laporan perjalanan dinas dengan tombol aksi dan badge status.
 */
const LaporanTable = ({
  data = [],
  loading = false,
  pagination,
  user,
  hasPermission,
  onOpenPelaksana,
  onView,
  onEdit,
  onPreviewPdf,
  onGenerateWord,
  onUploadFile,
  onPreviewUploaded,
  uploadingId
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
            <TableHeaderCell className="w-60">No. &amp; Tanggal Surat Tugas</TableHeaderCell>
            <TableHeaderCell>Maksud &amp; Lokasi Kegiatan</TableHeaderCell>
            <TableHeaderCell className="text-center">Pelaksana Tugas</TableHeaderCell>
            <TableHeaderCell>Tanggal Laporan &amp; Pembuat</TableHeaderCell>
            <TableHeaderCell className="text-center">Status</TableHeaderCell>
            <TableHeaderCell className="text-center w-28">Aksi</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index} className="animate-pulse">
                <TableCell colSpan={7} className="py-4 text-center">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mx-auto"></div>
                </TableCell>
              </TableRow>
            ))
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="px-4 py-10 text-center text-gray-500">
                Tidak ada data laporan ditemukan
              </TableCell>
            </TableRow>
          ) : (
            data.map((item, index) => {
              const suratTugas = item.surat_tugas || item.suratTugas || {};
              const noSurat = item.nomor_surat_tugas || suratTugas.no_surat || '-';
              const rawStatus = item.workflow_status || item.status_laporan || '';
              const { label: statusLabel, className: statusClass } = getStatusMeta(rawStatus);
              const isDraft = rawStatus === 'draft' || rawStatus === 'create';
              const isRejected = rawStatus === 'reject';

              const rowPelaksanas = item.pelaksanas || suratTugas.pelaksanas || [];
              const countPegawai = rowPelaksanas.filter(p => (p.tipe_pelaksana || '').toLowerCase() !== 'mitra').length;
              const countMitra = rowPelaksanas.filter(p => (p.tipe_pelaksana || '').toLowerCase() === 'mitra').length;

              const userNip = user?.nip_baru || user?.pegawai?.nip_baru;
              const isPelaksana = rowPelaksanas.some(p => p.nip_nik === userNip);
              const canEdit = (isPelaksana && (isDraft || isRejected)) || (!isDraft && checkRole(user, SUPERADMIN_ROLES));
              const hasFile = !!(item.file_path || item.file_laporan);

              return (
                <TableRow key={item.slug || item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <TableCell className="text-center text-gray-500">
                    {(pagination.page - 1) * pagination.limit + index + 1}
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className="font-semibold text-gray-900 dark:text-white leading-snug">{noSurat}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {suratTugas.tgl_surat ? formatDateRange(suratTugas.tgl_surat, suratTugas.tgl_surat) : '-'}
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-600 dark:text-gray-300">
                    <div className="font-semibold text-gray-900 dark:text-white leading-snug">{suratTugas.tujuan_kegiatan || item.tujuan_kegiatan || '-'}</div>
                    <div className="text-xs text-gray-500 mt-0.5">Lokasi: {suratTugas.lokasi_tujuan || '-'}</div>
                  </TableCell>
                  <TableCell className="text-center">
                    <button
                      type="button"
                      onClick={() => onOpenPelaksana(item)}
                      className="inline-flex items-center gap-1 p-1 rounded hover:bg-gray-100 text-xs font-semibold cursor-pointer"
                    >
                      {countPegawai > 0 && <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">{countPegawai} Pegawai</span>}
                      {countMitra > 0 && <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">{countMitra} Mitra</span>}
                    </button>
                  </TableCell>
                  <TableCell className="text-gray-600 dark:text-gray-300 text-xs">
                    <div>{item.tanggal_laporan || '-'}</div>
                    <div className="text-gray-400">Oleh: {item.pembuat_laporan?.nama || '-'}</div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={`inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button intent="view" onClick={() => onView(item)} title="Detail" className="p-1.5">
                        <Info size={16} />
                      </Button>
                      {canEdit && (
                        <Button intent="edit" onClick={() => onEdit(item)} title="Ubah" className="p-1.5">
                          <Pencil size={16} />
                        </Button>
                      )}
                      {!hasFile && (
                        <Button intent="view" onClick={() => onPreviewPdf(item)} title="PDF" className="p-1.5">
                          <PdfIcon className="w-4 h-4" />
                        </Button>
                      )}
                      {hasFile && (
                        <Button intent="view" onClick={() => onPreviewUploaded(item)} title="Lihat Berkas" className="p-1.5">
                          <PdfIcon className="w-4 h-4" />
                        </Button>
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
  );
};

export default LaporanTable;
