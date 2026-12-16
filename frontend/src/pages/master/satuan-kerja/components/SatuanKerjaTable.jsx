import React from "react";
import { ChevronUp, ChevronDown, Info, Pencil, Trash2 } from "lucide-react";
import Button from "../../../../components/ui/Button";
import { canManageResource } from "../../../../utils/roleHelper";

/**
 * SatuanKerjaTable Component
 * 
 * Tabel daftar Satuan Kerja BPS dengan header sortable dan tombol aksi berstandar intent & ikon.
 */
const SatuanKerjaTable = ({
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
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-4 py-3 font-semibold tracking-wide">No</th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort("kode")}
            >
              <div className="flex items-center gap-1.5">
                Kode
                {sort.key === "kode" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort("nama")}
            >
              <div className="flex items-center gap-1.5">
                Nama
                {sort.key === "nama" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort("ibukota")}
            >
              <div className="flex items-center gap-1.5">
                Ibukota
                {sort.key === "ibukota" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort("nama_kepala")}
            >
              <div className="flex items-center gap-1.5">
                Kepala Satuan Kerja
                {sort.key === "nama_kepala" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort("status")}
            >
              <div className="flex items-center gap-1.5">
                Status
                {sort.key === "status" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center w-28">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                <td colSpan={7} className="px-4 py-3 text-center">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mx-auto"></div>
                </td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                Tidak ada data ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2 text-gray-500">
                  {(pagination.page - 1) * pagination.limit + index + 1}
                </td>
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.kode}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.ibukota}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama_kepala || "-"}</td>
                <td className="px-4 py-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    item.status
                      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                  }`}>
                    {item.status ? "Aktif" : "Tidak Aktif"}
                  </span>
                </td>
                <td className="px-4 py-2 flex items-center justify-center gap-1.5">
                  <Button intent="view" onClick={() => onView(item)} title="Detail" aria-label="Detail">
                    <Info size={16} />
                  </Button>
                  {canManageResource(user, item, hasPermission("master.satuan-kerja.update")) && (
                    <Button intent="edit" onClick={() => onEdit(item)} title="Edit" aria-label="Edit">
                      <Pencil size={16} />
                    </Button>
                  )}
                  {canManageResource(user, item, hasPermission("master.satuan-kerja.delete")) && (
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

export default SatuanKerjaTable;
