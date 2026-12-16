import React from 'react';
import { Pencil, Trash2, Info } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Komponen Tabel Master Konfigurasi Sistem.
 */
const ConfigsTable = ({
  data,
  loading,
  pagination,
  canManage,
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
            <th className="px-4 py-3 font-semibold tracking-wide">Key</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Satuan Kerja</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Value Preview</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Deskripsi</th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-40" /></td>
                <td className="px-4 py-2"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                Tidak ada data konfigurasi ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => {
              const preview =
                typeof item.value === 'object'
                  ? JSON.stringify(item.value)
                  : String(item.value);

              return (
                <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-2 text-gray-500">
                    {(pagination.page - 1) * pagination.limit + index + 1}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs font-semibold text-primary-600 dark:text-primary-400">
                    {item.key}
                  </td>
                  <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                    {item.satuan_kerja ? (
                      `${item.satuan_kerja.kode} - ${item.satuan_kerja.nama}`
                    ) : (
                      <span className="italic text-gray-400">Global (Semua Satker)</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-gray-700 dark:text-gray-300 max-w-xs truncate font-mono text-xs">
                    {preview}
                  </td>
                  <td className="px-4 py-2 text-gray-500 dark:text-gray-400 text-xs">
                    {item.description || '-'}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button intent="view" onClick={() => onView(item)} title="Detail">
                        <Info size={18} />
                      </Button>
                      {canManage && (
                        <>
                          <Button intent="edit" onClick={() => onEdit(item)} title="Edit">
                            <Pencil size={18} />
                          </Button>
                          <Button intent="delete" onClick={() => onDelete(item.id, item.key)} title="Hapus">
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

export default ConfigsTable;
