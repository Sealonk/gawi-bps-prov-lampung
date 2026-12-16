import React from 'react';
import { ChevronUp, ChevronDown, Eye, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Komponen Tabel Master Ruang Rapat.
 */
const RapatRuanganTable = ({
  data,
  loading,
  sort,
  onSort,
  pagination,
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
              onClick={() => onSort('nama_room')}
            >
              <div className="flex items-center gap-2">
                Nama Ruangan
                <span className="text-gray-400">
                  {sort.key === 'nama_room' && (
                    sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                  )}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 font-semibold tracking-wide">Lokasi</th>
            <th
              className="px-4 py-3 font-semibold tracking-wide text-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('kapasitas')}
            >
              <div className="flex items-center justify-center gap-2">
                Kapasitas
                <span className="text-gray-400">
                  {sort.key === 'kapasitas' && (
                    sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                  )}
                </span>
              </div>
            </th>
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
                <td className="px-4 py-2 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16 mx-auto" /></td>
                <td className="px-4 py-2"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                Tidak ada data ruangan rapat ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || '-'}</td>
                <td className="px-4 py-2 text-gray-900 dark:text-white font-medium">{item.nama_room}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.lokasi || '-'}</td>
                <td className="px-4 py-2 text-center text-gray-600 dark:text-gray-300">{item.kapasitas} orang</td>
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
                      <Eye size={18} />
                    </Button>
                    <Button intent="edit" onClick={() => onEdit(item)} title="Edit">
                      <Pencil size={18} />
                    </Button>
                    <Button intent="delete" onClick={() => onDelete(item)} title="Hapus">
                      <Trash2 size={18} />
                    </Button>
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

export default RapatRuanganTable;
