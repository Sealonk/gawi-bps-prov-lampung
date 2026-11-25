import React from 'react';
import { Eye, Edit3, Trash2 } from 'lucide-react';
import {
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
} from '../../../components/ui/Table';
import Button from '../../../components/ui/Button';

/**
 * StandardTable Component
 * 
 * Menampilkan baris data entitas dengan tombol aksi terstandarisasi.
 * Standar baris kode file ini: 80 - 150 baris.
 * 
 * @param {Array} items - Daftar objek data yang akan dirender
 * @param {Function} onDetail - Callback saat tombol Detail diklik
 * @param {Function} onEdit - Callback saat tombol Edit diklik
 * @param {Function} onDelete - Callback saat tombol Hapus diklik
 */
const StandardTable = ({ items = [], onDetail, onEdit, onDelete }) => {
  if (!items || items.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500 dark:text-gray-400">
        <p className="text-sm">Tidak ada data yang ditemukan.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
            <TableHeaderCell>Kode</TableHeaderCell>
            <TableHeaderCell>Nama Entitas</TableHeaderCell>
            <TableHeaderCell>Satuan Kerja</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="w-36 text-center">Aksi</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((row, index) => (
            <TableRow key={row.id || index} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
              <TableCell className="text-center font-medium text-gray-500">
                {index + 1}
              </TableCell>

              <TableCell className="font-mono text-xs">
                {row.kode || '-'}
              </TableCell>

              <TableCell>
                <div className="font-medium text-gray-900 dark:text-white">
                  {row.nama}
                </div>
                {row.deskripsi && (
                  <div className="text-xs text-gray-500 line-clamp-1">
                    {row.deskripsi}
                  </div>
                )}
              </TableCell>

              <TableCell>
                {row.satuanKerja?.nama || row.satuan_kerja_kode || '-'}
              </TableCell>

              <TableCell>
                {/* Badge Status Standar */}
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    row.status
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                  }`}
                >
                  {row.status ? 'Aktif' : 'Non-Aktif'}
                </span>
              </TableCell>

              <TableCell>
                {/* 
                  [PENTING] Penggunaan Button Standar GAWI:
                  - Detail: intent="view"
                  - Ubah: intent="edit"
                  - Hapus: intent="delete"
                */}
                <div className="flex items-center justify-center gap-1">
                  <Button
                    intent="view"
                    onClick={() => onDetail(row)}
                    title="Lihat Detail"
                    className="p-1.5"
                  >
                    <Eye size={16} />
                  </Button>

                  <Button
                    intent="edit"
                    onClick={() => onEdit(row)}
                    title="Ubah Data"
                    className="p-1.5"
                  >
                    <Edit3 size={16} />
                  </Button>

                  <Button
                    intent="delete"
                    onClick={() => onDelete(row)}
                    title="Hapus Data"
                    className="p-1.5"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default StandardTable;
