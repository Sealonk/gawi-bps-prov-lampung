import React from 'react';
import { ChevronUp, ChevronDown, Info, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Komponen Tabel Master Akun Bank.
 */
const AkunBankTable = ({
  data,
  loading,
  sort,
  onSort,
  pagination,
  canView,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-4 py-3 font-semibold tracking-wide">No</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Satuan Kerja</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Tipe</th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nip_baru')}
            >
              <div className="flex items-center gap-2">
                NIP/NIK
                <span className="text-gray-400">
                  {sort.key === 'nip_baru' && (
                    sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                  )}
                </span>
              </div>
            </th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nama_bank')}
            >
              <div className="flex items-center gap-2">
                Nama Bank
                <span className="text-gray-400">
                  {sort.key === 'nama_bank' && (
                    sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                  )}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 font-semibold tracking-wide">No Rekening</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Nama Rekening</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36" /></td>
                <td className="px-4 py-2"><div className="h-8 w-20 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                Tidak ada data akun bank ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || '-'}</td>
                <td className="px-4 py-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    item.tipe_pemilik === 'Mitra'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                      : item.tipe_pemilik === 'Stakeholder'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                      : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                  }`}>
                    {item.tipe_pemilik || 'Pegawai'}
                  </span>
                </td>
                <td className="px-4 py-2 text-gray-900 dark:text-white font-medium">
                  {item.tipe_pemilik === 'Stakeholder'
                    ? (item.stakeholder?.nip || item.nik_nip || item.stakeholder?.nama || '-')
                    : (item.nik_nip || item.nip_baru || '-')}
                </td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama_bank || '-'}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.no_rekening || '-'}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama_rekening || '-'}</td>
                <td className="px-4 py-2 text-center">
                  <div className="flex items-center justify-center gap-1">
                    {canView && (
                      <Button intent="view" onClick={() => onView(item)} title="Detail">
                        <Info size={18} />
                      </Button>
                    )}
                    {canUpdate && (
                      <Button intent="edit" onClick={() => onEdit(item)} title="Edit">
                        <Pencil size={18} />
                      </Button>
                    )}
                    {canDelete && (
                      <Button intent="delete" onClick={() => onDelete(item)} title="Hapus">
                        <Trash2 size={18} />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default AkunBankTable;
