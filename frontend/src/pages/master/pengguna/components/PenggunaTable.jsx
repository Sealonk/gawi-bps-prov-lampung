import React from "react";
import { ChevronUp, ChevronDown, Info, Pencil, Trash2 } from "lucide-react";
import Button from "../../../../components/ui/Button";
import { canManageResource } from "../../../../utils/roleHelper";

/**
 * PenggunaTable Component
 * 
 * Menampilkan daftar pengguna dengan role badges dan tombol aksi terstandarisasi.
 */
const PenggunaTable = ({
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
            <th className="px-4 py-3 font-semibold">Satuan Kerja</th>
            <th className="px-4 py-3 font-semibold">Pegawai</th>
            <th
              className="px-4 py-3 font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
              onClick={() => onSort("username")}
            >
              <div className="flex items-center gap-1.5">
                Username
                {sort.key === "username" && (sort.order === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
              </div>
            </th>
            <th className="px-4 py-3 font-semibold">Email</th>
            <th className="px-4 py-3 font-semibold">Roles</th>
            <th
              className="px-4 py-3 font-semibold text-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
              onClick={() => onSort("status")}
            >
              <div className="flex items-center justify-center gap-1.5">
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
              <tr key={idx} className="animate-pulse">
                <td colSpan={8} className="py-3 text-center">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mx-auto"></div>
                </td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-6 py-10 text-center text-gray-500">
                Tidak ada data pengguna ditemukan
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || item.satuan_kerja_nama || "-"}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.pegawai?.nama || item.nama_pegawai || "-"}</td>
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.username}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.email || "-"}</td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {item.roles && item.roles.length > 0 ? (
                      item.roles.map((role, idx) => (
                        <span key={idx} className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {role.name || role}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2 text-center">
                  <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${item.status ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}>
                    {item.status ? "Aktif" : "Tidak Aktif"}
                  </span>
                </td>
                <td className="px-4 py-2 text-center">
                  <div className="flex items-center justify-center gap-1">
                    {hasPermission("master.pengguna.view") && (
                      <Button intent="view" onClick={() => onView(item)} title="Detail" className="p-1.5">
                        <Info size={16} />
                      </Button>
                    )}
                    {canManageResource(user, item, hasPermission("master.pengguna.update")) && (
                      <Button intent="edit" onClick={() => onEdit(item)} title="Edit" className="p-1.5">
                        <Pencil size={16} />
                      </Button>
                    )}
                    {canManageResource(user, item, hasPermission("master.pengguna.delete")) && (
                      <Button intent="delete" onClick={() => onDelete(item)} title="Hapus" className="p-1.5">
                        <Trash2 size={16} />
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

export default PenggunaTable;
