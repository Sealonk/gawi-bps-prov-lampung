import React from 'react';
import { Eye, Pencil, Trash2, Send, Link as LinkIcon, ShieldCheck } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { formatDateRange } from '../../../../lib/dateUtils';
import { statusLabels } from '../hooks/usePermohonan';

const statusBadgeClasses = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  submit: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  approve: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  reject: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  created: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
};

export const PermohonanTable = ({
  data,
  loading,
  pagination,
  canEditDeleteSubmit,
  canCreateSuratFromRow,
  onView,
  onEdit,
  onVerify,
  onDelete,
  onCreateSurat,
  onGoToSuratTugas,
  onOpenPelaksana,
  onOpenStatusCatatan
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-4 py-3 font-semibold tracking-wide w-12 text-center">No</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Kegiatan / Judul</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Waktu & Tempat</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Pelaksana</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Status</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                <td className="px-4 py-3 text-center"><div className="h-4 w-6 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
                <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-1" /><div className="h-3 bg-gray-100 dark:bg-gray-700 rounded w-32" /></td>
                <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36 mb-1" /><div className="h-3 bg-gray-100 dark:bg-gray-700 rounded w-24" /></td>
                <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28" /></td>
                <td className="px-4 py-3 text-center"><div className="h-5 w-20 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto" /></td>
                <td className="px-4 py-3 text-center"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                Tidak ada data permohonan penugasan ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => {
              const canEditDelete = canEditDeleteSubmit(item);
              const canCreateSurat = canCreateSuratFromRow(item);
              const pelaksanaCount = Array.isArray(item.pelaksanas) ? item.pelaksanas.length : 0;

              return (
                <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3 text-gray-500 text-center">
                    {(pagination.page - 1) * pagination.limit + index + 1}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-gray-900 dark:text-white line-clamp-2">
                      {item.judul}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      Satker: {item.satuan_kerja?.nama || item.satuan_kerja_kode || '-'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-gray-800 dark:text-gray-200">
                      {formatDateRange(item.tgl_berangkat, item.tgl_pulang)}
                    </div>
                    <div className="text-gray-500 mt-0.5">{item.lokasi_tujuan || '-'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenPelaksana(item)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                    >
                      <span>{pelaksanaCount} Pelaksana</span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenStatusCatatan(item)}
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                        statusBadgeClasses[item.status] || 'bg-gray-100 text-gray-700'
                      }`}
                      title={item.status_catatan ? 'Klik untuk melihat catatan status' : 'Status Permohonan'}
                    >
                      {statusLabels[item.status] || item.status}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button intent="view" onClick={() => onView(item)} title="Lihat Detail">
                        <Eye size={18} />
                      </Button>

                      {item.status === 'submit' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onVerify(item)}
                          leftIcon={<ShieldCheck size={16} className="text-blue-600" />}
                          title="Verifikasi Permohonan"
                        >
                          Verifikasi
                        </Button>
                      )}

                      {canCreateSurat && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => onCreateSurat(item)}
                          leftIcon={<Send size={15} />}
                          title="Buat Surat Tugas"
                        >
                          Buat ST
                        </Button>
                      )}

                      {item.status === 'created' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onGoToSuratTugas(item)}
                          leftIcon={<LinkIcon size={15} className="text-purple-600" />}
                          title="Lihat Surat Tugas"
                        >
                          Lihat ST
                        </Button>
                      )}

                      {canEditDelete && (
                        <>
                          <Button intent="edit" onClick={() => onEdit(item)} title="Edit">
                            <Pencil size={18} />
                          </Button>
                          <Button intent="delete" onClick={() => onDelete(item)} title="Hapus">
                            <Trash2 size={18} />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
