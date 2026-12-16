import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import Select from '../../../components/ui/Select';
import Pagination from '../../../components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';
import { JENIS_LABELS, STATUS_STYLES, STATUS_LABELS, JENIS_COLORS } from './monitoringConstants';

/**
 * DokumenMonitoringTable Component
 * Tabel rincian arsip dokumen dengan pagination dan filter jenis
 */
const DokumenMonitoringTable = ({
  filteredDokumens,
  paginatedDokumens,
  filterJenis,
  setFilterJenis,
  categories,
  tablePage,
  setTablePage,
  totalPages,
  perPage,
  loading
}) => {
  return (
    <Card className="p-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Daftar Arsip
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Total {filteredDokumens.length} arsip ditemukan.
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Select
            value={filterJenis}
            onChange={(e) => { setFilterJenis(e.target.value); setTablePage(1); }}
            className="w-full h-10 text-sm rounded-xl"
          >
            <option value="">Semua Jenis Arsip</option>
            {categories.map((jenis) => (
              <option key={jenis} value={jenis}>{JENIS_LABELS[jenis] || jenis}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs text-sm">
        <Table>
          <TableHead className="bg-slate-100/90 dark:bg-gray-800">
            <TableRow>
              <TableHeaderCell className="w-12 text-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                No
              </TableHeaderCell>
              <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                Tanggal
              </TableHeaderCell>
              <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                Jenis
              </TableHeaderCell>
              <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                Nomor
              </TableHeaderCell>
              <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                Judul
              </TableHeaderCell>
              <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                Satker
              </TableHeaderCell>
              <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                Status
              </TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedDokumens.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400">
                  {loading ? 'Sedang memuat data...' : 'Tidak ada data'}
                </TableCell>
              </TableRow>
            ) : (
              paginatedDokumens.map((item, index) => {
                const categoryIndex = categories.indexOf(item.jenis);
                const color = categoryIndex >= 0 ? JENIS_COLORS[categoryIndex % JENIS_COLORS.length] : '#3b82f6';
                return (
                  <TableRow key={item.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <TableCell className="text-center">
                      {(tablePage - 1) * perPage + index + 1}
                    </TableCell>
                    <TableCell>
                      {item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                    </TableCell>
                    <TableCell>
                      <span
                        className="px-2.5 py-0.5 text-xs font-semibold rounded-full"
                        style={{
                          backgroundColor: `${color}20`,
                          color: color,
                          border: `1px solid ${color}40`
                        }}
                      >
                        {JENIS_LABELS[item.jenis] || item.jenis}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-gray-900 dark:text-white">{item.nomor || '-'}</TableCell>
                    <TableCell className="max-w-xs truncate">{item.judul}</TableCell>
                    <TableCell>{item.satuan_kerja?.nama || item.satuan_kerja_kode}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[item.status] || ''}`}>
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination
        currentPage={tablePage}
        totalPages={totalPages}
        totalItems={filteredDokumens.length}
        itemsPerPage={perPage}
        onPageChange={setTablePage}
      />
    </Card>
  );
};

DokumenMonitoringTable.propTypes = {
  filteredDokumens: PropTypes.array.isRequired,
  paginatedDokumens: PropTypes.array.isRequired,
  filterJenis: PropTypes.string.isRequired,
  setFilterJenis: PropTypes.func.isRequired,
  categories: PropTypes.array.isRequired,
  tablePage: PropTypes.number.isRequired,
  setTablePage: PropTypes.func.isRequired,
  totalPages: PropTypes.number.isRequired,
  perPage: PropTypes.number.isRequired,
  loading: PropTypes.bool.isRequired
};

export default DokumenMonitoringTable;
