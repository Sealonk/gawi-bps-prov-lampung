import React from 'react';
import { Pencil, Trash2, Info, Eye, EyeOff, Send, Check, Globe, XCircle } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { STATUS_OPTIONS } from '../hooks/useInformasi';

const getStatusBadge = (status) => {
  const opt = STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${opt.color}`}>
      {opt.label}
    </span>
  );
};

/**
 * InformasiTable Component
 * 
 * Tabel daftar pengumuman/berita dengan status badges dan tombol aksi workflow.
 */
const InformasiTable = ({
  data = [],
  loading = false,
  user,
  isAdmin,
  onDetail,
  onEdit,
  onDelete,
  onSubmitForApproval,
  onApprove,
  onOpenReject,
  onToggleTampil,
}) => {
  if (loading) {
    return (
      <div className="py-12 text-center text-gray-500">
        <p className="text-sm">Memuat data informasi...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500">
        <p className="text-sm">Tidak ada data informasi yang ditemukan.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
      <table className="w-full text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-4 py-3 font-semibold">Judul & Kategori</th>
            <th className="px-4 py-3 font-semibold">Pembuat</th>
            <th className="px-4 py-3 font-semibold text-center">Status</th>
            <th className="px-4 py-3 font-semibold text-center">Tampil Dashboard</th>
            <th className="px-4 py-3 font-semibold text-center w-36">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {data.map((item) => {
            const isOwner = item.created_by === user?.id;
            const canEdit = isAdmin || (isOwner && ['draft', 'rejected'].includes(item.status));
            const canSubmit = isOwner && ['draft', 'rejected'].includes(item.status);
            const canApprove = isAdmin && item.status === 'pending';

            return (
              <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <TableCell className="px-4 py-3">
                  <div className="font-semibold text-gray-900 dark:text-white leading-snug">{item.judul}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{item.kategori || 'Tanpa Kategori'}</div>
                </TableCell>
                <TableCell className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                  {item.pembuat_berita || item.creator?.name || '-'}
                </TableCell>
                <TableCell className="px-4 py-3 text-center">
                  {getStatusBadge(item.status)}
                </TableCell>
                <TableCell className="px-4 py-3 text-center">
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onToggleTampil(item)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                        item.is_tampil ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {item.is_tampil ? <Eye size={12} /> : <EyeOff size={12} />}
                      {item.is_tampil ? 'Tampil' : 'Sembunyi'}
                    </button>
                  ) : (
                    <span className="text-xs text-gray-500">{item.is_tampil ? 'Tampil' : 'Sembunyi'}</span>
                  )}
                </TableCell>
                <TableCell className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Button intent="view" onClick={() => onDetail(item)} title="Detail" className="p-1.5">
                      <Info size={16} />
                    </Button>
                    {canEdit && (
                      <Button intent="edit" onClick={() => onEdit(item)} title="Ubah" className="p-1.5">
                        <Pencil size={16} />
                      </Button>
                    )}
                    {canSubmit && (
                      <Button intent="submit" onClick={() => onSubmitForApproval(item)} title="Ajukan Persetujuan" className="p-1.5">
                        <Send size={16} />
                      </Button>
                    )}
                    {canApprove && (
                      <>
                        <Button intent="verify" onClick={() => onApprove(item, true)} title="Setujui & Publikasikan" className="p-1.5 bg-emerald-600 text-white">
                          <Globe size={16} />
                        </Button>
                        <Button intent="delete" onClick={() => onOpenReject(item)} title="Tolak" className="p-1.5">
                          <XCircle size={16} />
                        </Button>
                      </>
                    )}
                    {isAdmin && (
                      <Button intent="delete" onClick={() => onDelete(item)} title="Hapus" className="p-1.5">
                        <Trash2 size={16} />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const TableCell = ({ children, className = '' }) => <td className={className}>{children}</td>;

export default InformasiTable;
