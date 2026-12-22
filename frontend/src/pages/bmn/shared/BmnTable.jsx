import React from 'react';
import { Inbox, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';
import Pagination from '../../../components/ui/Pagination';

/** Kelas baris untuk tiket yang melewati batas hari kerja. */
export const BARIS_MERAH = 'bg-red-50 dark:bg-red-950/40 hover:bg-red-100/70 dark:hover:bg-red-950/60';

/**
 * Tabel BMN standar dengan status memuat, kosong, dan paginasi.
 *
 * @param {Array<{key: string, label: string, render: (row) => React.ReactNode, className?: string}>} columns
 * @param {Object} hasil - Paginator (`data`, `current_page`, `last_page`, `total`, `per_page`)
 */
const BmnTable = ({ columns, hasil, loading, error, kosong = 'Belum ada data.', onPageChange, isMerah, rowKey = (r) => r.id }) => {
  const rows = hasil?.data ?? [];
  const pesan = error ? 'Data gagal dimuat. Muat ulang halaman ini.' : kosong;

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableHeaderCell key={c.key} className={`whitespace-nowrap ${c.className ?? ''}`}>{c.label}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)} className={isMerah?.(row) ? BARIS_MERAH : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.className}>{c.render(row)}</TableCell>
                ))}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-12 text-center text-gray-500 dark:text-gray-400">
                  {loading ? <Loader2 size={24} className="mx-auto animate-spin" /> : <Inbox size={28} className="mx-auto" />}
                  <p className="mt-2">{loading ? 'Memuat data...' : pesan}</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {hasil?.total > 0 && (
        <Pagination
          currentPage={hasil.current_page}
          totalPages={hasil.last_page}
          totalItems={hasil.total}
          itemsPerPage={hasil.per_page}
          onPageChange={onPageChange}
        />
      )}
    </>
  );
};

export default BmnTable;
