import React from 'react';
import { ChevronUp, ChevronDown, Info, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Komponen Tabel Master Akun Zoom.
 */
const AkunZoomTable = ({
  data,
  loading,
  sort,
  onSort,
  pagination,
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
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nama_akun')}
            >
              <div className="flex items-center gap-2">
                Nama Akun
                <span className="text-gray-400">
                  {sort.key === 'nama_akun' && (
                    sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                  )}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 font-semibold tracking-wide">Email Akun</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Kapasitas</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Jumlah Lisensi</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Status</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36" /></td>
                <td className="px-4 py-2 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-12 mx-auto" /></td>
                <td className="px-4 py-2 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-12 mx-auto" /></td>
                <td className="px-4 py-2 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16 mx-auto" /></td>
                <td className="px-4 py-2"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                Tidak ada data akun zoom ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || '-'}</td>
                <td className="px-4 py-2 text-gray-900 dark:text-white font-medium">{item.nama_akun}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.email_akun || '-'}</td>
                <td className="px-4 py-2 text-center text-gray-600 dark:text-gray-300">{item.kapasitas}</td>
                <td className="px-4 py-2 text-center text-gray-600 dark:text-gray-300">{item.jumlah_lisensi}</td>
                <td className="px-4 py-2 text-center">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    item.status ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                  }`}>
                    {item.status ? 'Aktif' : 'Non-Aktif'}
                  </span>
                </td>
                <td className="px-4 py-2 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Button intent="view" onClick={() => onView(item)} title="Detail">
                      <Info size={18} />
                    </Button>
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

export default AkunZoomTable;
