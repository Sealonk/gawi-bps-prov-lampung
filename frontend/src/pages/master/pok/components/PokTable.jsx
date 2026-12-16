import React from "react";
import { Info, Pencil, Trash2, Copy } from "lucide-react";
import Button from "../../../../components/ui/Button";
import { canManageResource } from "../../../../utils/roleHelper";

/**
 * PokTable Component
 * 
 * Tabel daftar item POK (Petunjuk Operasional Kegiatan) BPS.
 */
const PokTable = ({
  data = [],
  loading = false,
  pagination,
  user,
  hasPermission,
  onView,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
      <table className="w-full text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-4 py-3 font-semibold">No</th>
            <th className="px-4 py-3 font-semibold">Tahun</th>
            <th className="px-4 py-3 font-semibold">Satuan Kerja</th>
            <th className="px-4 py-3 font-semibold">Program</th>
            <th className="px-4 py-3 font-semibold">Kegiatan</th>
            <th className="px-4 py-3 font-semibold">KRO / RO</th>
            <th className="px-4 py-3 font-semibold">Komponen</th>
            <th className="px-4 py-3 font-semibold">Akun</th>
            <th className="px-4 py-3 font-semibold">Detil</th>
            <th className="px-4 py-3 font-semibold text-center w-28">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <tr key={idx} className="animate-pulse bg-white dark:bg-gray-800">
                <td colSpan={10} className="px-4 py-3 text-center">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mx-auto"></div>
                </td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={10} className="px-6 py-10 text-center text-gray-500">
                Tidak ada data POK ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2.5 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2.5 font-medium">{item.tahun_anggaran}</td>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">
                  {item.satuan_kerja?.nama || item.satuan_kerja_kode || "-"}
                </td>
                <td className="px-4 py-2.5">
                  <div className="font-semibold">{item.kode_program}</div>
                  <div className="text-xs text-gray-500 line-clamp-1">{item.nama_program}</div>
                </td>
                <td className="px-4 py-2.5">
                  <div className="font-semibold">{item.kode_kegiatan}</div>
                  <div className="text-xs text-gray-500 line-clamp-1">{item.nama_kegiatan}</div>
                </td>
                <td className="px-4 py-2.5 text-xs">
                  <div><span className="font-semibold">KRO:</span> {item.kode_output}</div>
                  <div><span className="font-semibold">RO:</span> {item.kode_sub_output}</div>
                </td>
                <td className="px-4 py-2.5 text-xs">
                  <div className="font-mono">{item.kode_komponen}.{item.kode_sub_komponen}</div>
                  <div className="text-gray-500 line-clamp-1">{item.nama_komponen}</div>
                </td>
                <td className="px-4 py-2.5">
                  <div className="font-mono font-semibold">{item.kode_akun}</div>
                  <div className="text-xs text-gray-500 line-clamp-1">{item.nama_akun}</div>
                </td>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300 max-w-xs truncate">
                  {item.detil || "-"}
                </td>
                <td className="px-4 py-2.5 flex items-center justify-center gap-1.5">
                  <Button intent="view" onClick={() => onView(item)} title="Detail" aria-label="Detail">
                    <Info size={16} />
                  </Button>
                  {canManageResource(user, item, hasPermission("master.pok.create")) && (
                    <Button
                      intent="neutral"
                      onClick={() => onDuplicate?.(item)}
                      title="Duplikat POK"
                      aria-label="Duplikat POK"
                      className="text-sky-600 hover:text-sky-700"
                    >
                      <Copy size={16} />
                    </Button>
                  )}
                  {canManageResource(user, item, hasPermission("master.pok.update")) && (
                    <Button intent="edit" onClick={() => onEdit(item)} title="Edit" aria-label="Edit">
                      <Pencil size={16} />
                    </Button>
                  )}
                  {canManageResource(user, item, hasPermission("master.pok.delete")) && (
                    <Button intent="delete" onClick={() => onDelete(item)} title="Hapus" aria-label="Hapus">
                      <Trash2 size={16} />
                    </Button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PokTable;
