import React from 'react';
import { Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../../components/ui/Table';

const statusLabels = {
  belum: 'Belum Dikerjakan',
  sedang: 'Sedang Dikerjakan',
  selesai: 'Selesai'
};

const statusColors = {
  belum: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  sedang: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  selesai: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
};

const progressColor = (p) => {
  if (p >= 100) return 'bg-emerald-500';
  if (p > 0) return 'bg-blue-500';
  return 'bg-gray-400';
};

const formatWaktuRapat = (rapat) => {
  if (!rapat) return '-';
  const tgl = rapat.tanggal
    ? new Date(rapat.tanggal).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '';
  const mulai = rapat.waktu_mulai ? String(rapat.waktu_mulai).slice(0, 5) : '';
  const selesai = rapat.waktu_selesai ? String(rapat.waktu_selesai).slice(0, 5) : '';
  const waktu = mulai && selesai ? `${mulai} - ${selesai}` : '';
  return [tgl, waktu].filter(Boolean).join(', ');
};

const formatLokasiRapat = (rapat) => {
  if (!rapat) return '-';
  const ruangan = rapat.rapat_room?.nama_ruangan || rapat.rapat_room?.name || '';
  const jenis = rapat.jenis_rapat
    ? rapat.jenis_rapat.charAt(0).toUpperCase() + rapat.jenis_rapat.slice(1)
    : '';
  const online = rapat.zoom_link ? ` (Zoom: ${rapat.zoom_link})` : '';
  if (ruangan) return `${jenis ? jenis + ' - ' : ''}${ruangan}${online}`;
  if (jenis) return jenis + online;
  return '-';
};

export const TindakLanjutTable = ({
  groupedRows,
  loading,
  canEditProgressOf,
  onOpenPicModal,
  onOpenEdit,
  onDelete
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
            <TableHeaderCell>Kegiatan & Uraian Tindak Lanjut</TableHeaderCell>
            <TableHeaderCell className="w-48">PIC</TableHeaderCell>
            <TableHeaderCell className="w-36 text-center">Status</TableHeaderCell>
            <TableHeaderCell className="w-32 text-center">Progress</TableHeaderCell>
            <TableHeaderCell className="w-48 text-center">Aksi</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i} className="animate-pulse">
                <TableCell className="text-center"><div className="h-4 w-6 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></TableCell>
                <TableCell><div className="h-4 w-64 bg-gray-200 dark:bg-gray-700 rounded mb-1" /><div className="h-3 w-40 bg-gray-100 dark:bg-gray-800 rounded" /></TableCell>
                <TableCell><div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" /></TableCell>
                <TableCell><div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></TableCell>
                <TableCell><div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></TableCell>
                <TableCell><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></TableCell>
              </TableRow>
            ))
          ) : groupedRows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-12 text-text-muted">
                Tidak ada data tindak lanjut ditemukan
              </TableCell>
            </TableRow>
          ) : (
            groupedRows.map((group, gIdx) => {
              const rapat = group.rapat;
              return (
                <React.Fragment key={group.key}>
                  {/* Header Grup Rapat */}
                  <tr className="bg-gray-50/80 dark:bg-gray-800/80 border-t-2 border-primary-500/30">
                    <td colSpan={6} className="px-4 py-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-text-muted">
                        <span className="font-semibold text-text-main text-sm">
                          {rapat?.nama_kegiatan || 'Rapat Tanpa Judul'}
                        </span>
                        <div className="flex items-center gap-3">
                          <span>{formatWaktuRapat(rapat)}</span>
                          <span>•</span>
                          <span>{formatLokasiRapat(rapat)}</span>
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* Baris item tindak lanjut */}
                  {group.items.map((item, idx) => {
                    const canEdit = canEditProgressOf(item);
                    return (
                      <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <TableCell className="text-center text-text-muted text-xs">
                          {gIdx + 1}.{idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-text-main text-sm">{item.uraian}</div>
                          {item.catatan && (
                            <div className="text-xs text-text-muted mt-1 italic">
                              Catatan: {item.catatan}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-text-main">
                          {item.pic?.nama_gelar || item.pic?.nama || item.penanggung_jawab?.nama_gelar || item.penanggung_jawab?.nama || item.pic_nip_baru || '-'}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[item.status] || 'bg-gray-100'}`}>
                            {statusLabels[item.status] || item.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full ${progressColor(item.progress)}`}
                                style={{ width: `${item.progress || 0}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono font-medium">{item.progress || 0}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {canEdit && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => onOpenPicModal(item)}
                                  leftIcon={<CheckCircle2 size={14} className="text-emerald-600" />}
                                  title="Update Progres"
                                >
                                  Progres
                                </Button>
                                <Button
                                  size="sm"
                                  intent="edit"
                                  onClick={() => onOpenEdit(item)}
                                  title="Edit"
                                >
                                  <Pencil size={15} />
                                </Button>
                                <Button
                                  size="sm"
                                  intent="delete"
                                  onClick={() => onDelete(item)}
                                  title="Hapus"
                                >
                                  <Trash2 size={15} />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </React.Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};
