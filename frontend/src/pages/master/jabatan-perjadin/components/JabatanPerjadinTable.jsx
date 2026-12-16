import React from 'react';
import { Info, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Komponen Tabel Master Jabatan Perjadin.
 */
const JabatanPerjadinTable = ({
  data,
  loading,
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
            <th className="px-4 py-3 font-semibold tracking-wide">Tahun</th>
            <th className="px-4 py-3 font-semibold tracking-wide">KPA</th>
            <th className="px-4 py-3 font-semibold tracking-wide">PPK PPIS</th>
            <th className="px-4 py-3 font-semibold tracking-wide">PPK Dukman</th>
            <th className="px-4 py-3 font-semibold tracking-wide">Bendahara</th>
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
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28" /></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28" /></td>
                <td className="px-4 py-2"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                Tidak ada data jabatan perjadin ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || '-'}</td>
                <td className="px-4 py-2 text-gray-900 dark:text-white font-medium">{item.tahun}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.kpa?.nama_gelar || item.kpa?.nama || item.nip_kpa || '-'}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.ppk_ppis?.nama_gelar || item.ppk_ppis?.nama || item.nip_ppk_ppis || '-'}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.ppk_dukman?.nama_gelar || item.ppk_dukman?.nama || item.nip_ppk_dukman || '-'}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.bendahara?.nama_gelar || item.bendahara?.nama || item.nip_bendahara_pengeluaran || '-'}</td>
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

export default JabatanPerjadinTable;
