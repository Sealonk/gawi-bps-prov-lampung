import React from 'react';
import { ChevronUp, ChevronDown, Search, Info, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { canManageResource } from '../../../../utils/roleHelper';

/**
 * PegawaiTable Component
 * 
 * Menampilkan data tabel pegawai dengan sortable headers dan tombol aksi.
 */
const PegawaiTable = ({
  data = [],
  loading = false,
  sort,
  onSort,
  pagination,
  satuanKerjaList = [],
  timKerjaList = [],
  user,
  hasPermission,
  isReadOnlyRole,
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
            <th 
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nip_baru')}
            >
              <div className="flex items-center gap-2">
                NIP
                <span className="text-gray-400">
                  {sort.key === 'nip_baru' && (sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
                </span>
              </div>
            </th>
            <th 
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nama')}
            >
              <div className="flex items-center gap-2">
                Nama
                <span className="text-gray-400">
                  {sort.key === 'nama' && (sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
                </span>
              </div>
            </th>
            <th 
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('jabatan')}
            >
              <div className="flex items-center gap-2">
                Jabatan
                <span className="text-gray-400">
                  {sort.key === 'jabatan' && (sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
                </span>
              </div>
            </th>
            <th 
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nama_satuan_kerja')}
            >
              <div className="flex items-center gap-2">
                Satuan Kerja
                <span className="text-gray-400">
                  {sort.key === 'nama_satuan_kerja' && (sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
                </span>
              </div>
            </th>
            <th 
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('nama_tim_kerja')}
            >
              <div className="flex items-center gap-2">
                Tim Kerja
                <span className="text-gray-400">
                  {sort.key === 'nama_tim_kerja' && (sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
                </span>
              </div>
            </th>
            <th 
              className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => onSort('status')}
            >
              <div className="flex items-center gap-2">
                Status
                <span className="text-gray-400">
                  {sort.key === 'status' && (sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:border-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div></td>
                <td className="px-4 py-2">
                  <div className="flex justify-center gap-2">
                    <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  </div>
                </td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                <div className="flex flex-col items-center justify-center gap-2">
                  <Search size={32} className="text-gray-300" />
                  <p>Tidak ada data ditemukan</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.nip_baru}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.jabatan || '-'}</td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                  {item.satuan_kerja?.nama || item.nama_satuan_kerja || satuanKerjaList.find(s => s.kode === item.satuan_kerja_kode)?.nama || '-'}
                </td>
                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                  {item.tim_kerja?.nama || item.nama_tim_kerja || timKerjaList.find(t => t.id === item.tim_kerja_id)?.nama || '-'}
                </td>
                <td className="px-4 py-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    Number(item.status) === 1 || item.status === true
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                  }`}>
                    {Number(item.status) === 1 || item.status === true ? 'Aktif' : 'Tidak Aktif'}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-center gap-2">
                    {hasPermission('master.pegawai.view') && (
                      <Button intent="view" onClick={() => onView(item)} title="Detail">
                        <Info size={20} />
                      </Button>
                    )}
                    {!isReadOnlyRole && canManageResource(user, item, hasPermission('master.pegawai.update')) && (
                      <Button intent="edit" onClick={() => onEdit(item)} title="Edit">
                        <Pencil size={20} />
                      </Button>
                    )}
                    {!isReadOnlyRole && canManageResource(user, item, hasPermission('master.pegawai.delete')) && (
                      <Button intent="delete" onClick={() => onDelete(item)} title="Hapus">
                        <Trash2 size={20} />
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

export default PegawaiTable;
