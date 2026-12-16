import React from 'react';
import { Info, Plus } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import { tipeLabel } from '../../../components/aktivitas/AktivitasList';

/**
 * Tabel daftar pegawai beserta ringkasan aktivitas dan paginasi.
 */
const AktivitasTable = ({
    rows,
    loading,
    meta,
    selected,
    allSelected,
    canManagePegawai,
    onToggleAll,
    onToggleOne,
    onPageChange,
    onOpenDetail,
    onOpenForm,
}) => (
    <Card className="overflow-hidden">
        <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    <tr>
                        <th className="w-10 px-4 py-3">
                            <input
                                type="checkbox"
                                className="size-4 cursor-pointer rounded border-gray-300"
                                checked={allSelected}
                                onChange={onToggleAll}
                                aria-label="Pilih semua"
                            />
                        </th>
                        <th className="px-4 py-3 text-left">Pegawai</th>
                        <th className="px-4 py-3 text-left">Aktivitas</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {rows.length === 0 && !loading && (
                        <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                Tidak ada data pegawai.
                            </td>
                        </tr>
                    )}
                    {rows.map((pegawai) => (
                        <tr
                            key={pegawai.nip_baru}
                            className="align-top transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        >
                            <td className="px-4 py-3">
                                <input
                                    type="checkbox"
                                    className="size-4 cursor-pointer rounded border-gray-300"
                                    checked={selected.includes(pegawai.nip_baru)}
                                    onChange={() => onToggleOne(pegawai.nip_baru)}
                                    aria-label={`Pilih ${pegawai.nama}`}
                                />
                            </td>
                            <td className="min-w-[220px] px-4 py-3">
                                <p className="font-semibold text-gray-900 dark:text-white">{pegawai.nama}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{pegawai.nip_baru}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{pegawai.jabatan}</p>
                            </td>
                            <td className="px-4 py-3">
                                {pegawai.aktivitas.length === 0 ? (
                                    <span className="text-gray-400">—</span>
                                ) : (
                                    <ul className="space-y-1">
                                        {pegawai.aktivitas.map((item, idx) => (
                                            <li key={idx} className="text-gray-700 dark:text-gray-200">
                                                <span className="mr-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                                                    [{tipeLabel(item)}]
                                                </span>
                                                {item.judul}
                                                {item.lokasi && (
                                                    <span className="text-gray-500 dark:text-gray-400"> — {item.lokasi}</span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                <div className="inline-flex gap-1">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        title="Detail & QR"
                                        aria-label="Detail"
                                        onClick={() => onOpenDetail(pegawai.nip_baru)}
                                        leftIcon={<Info size={16} />}
                                    />
                                    {canManagePegawai?.(pegawai.nip_baru) && (
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            title="Tambah kegiatan"
                                            aria-label="Tambah kegiatan"
                                            onClick={() => onOpenForm(pegawai.nip_baru)}
                                            leftIcon={<Plus size={16} />}
                                        />
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

        <div className="border-t border-gray-100 p-4 dark:border-gray-700">
            <Pagination
                currentPage={meta.page}
                totalPages={meta.lastPage}
                totalItems={meta.total}
                itemsPerPage={meta.perPage}
                onPageChange={onPageChange}
            />
        </div>
    </Card>
);

export default AktivitasTable;
