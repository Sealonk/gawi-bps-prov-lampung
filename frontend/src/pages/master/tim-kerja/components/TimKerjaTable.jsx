import React from "react";
import { ChevronUp, ChevronDown, Info, Pencil, Trash2 } from "lucide-react";
import Button from "../../../../components/ui/Button";
import { canManageResource } from "../../../../utils/roleHelper";

/**
 * TimKerjaTable Component
 * 
 * Tabel daftar Tim Kerja BPS dengan header sortable dan aksi terstandarisasi.
 */
const TimKerjaTable = ({
  data = [],
  loading = false,
  sort,
  onSort,
  pagination,
  user,
  hasPermission,
  onView,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
      <table className="w-full text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-4 py-3 font-semibold">No</th>
            <th className="px-4 py-3 font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => onSort("tahun")}>
              <div className="flex items-center gap-1">
                Tahun
                {sort.key === "tahun" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th className="px-4 py-3 font-semibold">Satuan Kerja</th>
            <th className="px-4 py-3 font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => onSort("kode")}>
              <div className="flex items-center gap-1">
                Kode
                {sort.key === "kode" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th className="px-4 py-3 font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => onSort("nama")}>
              <div className="flex items-center gap-1">
                Nama Tim
                {sort.key === "nama" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th className="px-4 py-3 font-semibold">Akronim</th>
            <th className="px-4 py-3 font-semibold">Ketua Tim</th>
            <th className="px-4 py-3 font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-center" onClick={() => onSort("status")}>
              <div className="flex items-center justify-center gap-1">
                Status
                {sort.key === "status" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th className="px-4 py-3 font-semibold text-center w-28">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <tr key={idx} className="animate-pulse bg-white dark:bg-gray-800">
                <td colSpan={9} className="px-4 py-3 text-center">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mx-auto"></div>
                </td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={9} className="px-6 py-10 text-center text-gray-500">
                Tidak ada data tim kerja ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2.5 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2.5 font-medium">{item.tahun}</td>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || item.satuan_kerja_kode || "-"}</td>
                <td className="px-4 py-2.5 font-medium">{item.kode}</td>
                <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">{item.nama}</td>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{item.akronim || "-"}</td>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{item.nama_ketua || item.ketua?.nama || "-"}</td>
                <td className="px-4 py-2.5 text-center">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    item.status
                      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                  }`}>
                    {item.status ? "Aktif" : "Tidak Aktif"}
                  </span>
                </td>
                <td className="px-4 py-2.5 flex items-center justify-center gap-1.5">
                  <Button intent="view" onClick={() => onView(item)} title="Detail" aria-label="Detail">
                    <Info size={16} />
                  </Button>
                  {canManageResource(user, item, hasPermission("master.tim-kerja.update")) && (
                    <Button intent="edit" onClick={() => onEdit(item)} title="Edit" aria-label="Edit">
                      <Pencil size={16} />
                    </Button>
                  )}
                  {canManageResource(user, item, hasPermission("master.tim-kerja.delete")) && (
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

export default TimKerjaTable;
