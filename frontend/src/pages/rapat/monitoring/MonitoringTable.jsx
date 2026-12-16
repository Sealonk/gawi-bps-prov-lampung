import React from 'react';
import { Eye, Download, Loader2, CheckCircle2, Clock } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Pagination from '../../../components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';
import { formatDateRange } from '../../../lib/dateUtils';

const STATUS_BADGE = {
  draf: { label: 'Draf', className: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200' },
  menunggu_approval: { label: 'Menunggu Approval', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
  disetujui: { label: 'Disetujui', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' },
  tindak_lanjut: { label: 'Tindak Lanjut', className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300' },
  dokumentasi: { label: 'Dokumentasi', className: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300' },
  selesai: { label: 'Selesai', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' },
  ditolak: { label: 'Ditolak', className: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300' },
};

/**
 * Komponen Tabel Monitoring Rapat dengan tab Selesai dan Belum Selesai.
 */
const MonitoringTable = ({
  activeTab = 'selesai',
  tabCounts = { selesai: 0, belum_selesai: 0 },
  onTabChange,
  bookings,
  tableLoading,
  tablePage,
  tableTotal,
  perPage,
  downloadingId,
  onPageChange,
  onView,
  onDownloadAll,
}) => {
  const tabs = [
    {
      key: 'selesai',
      label: 'Daftar Rapat (Selesai)',
      count: tabCounts.selesai ?? 0,
      icon: <CheckCircle2 size={15} />,
      activeClass: 'bg-emerald-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
      badgeActive: 'bg-white/20 text-white',
      badgeInactive: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    },
    {
      key: 'belum_selesai',
      label: 'Daftar Rapat (Belum Selesai)',
      count: tabCounts.belum_selesai ?? 0,
      icon: <Clock size={15} />,
      activeClass: 'bg-amber-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700',
      badgeActive: 'bg-white/20 text-white',
      badgeInactive: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    },
  ];

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-gray-100 dark:border-gray-700/70">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange?.(tab.key)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive ? tab.activeClass : tab.inactiveClass
                }`}
              >
                <span className="shrink-0">{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? tab.badgeActive : tab.badgeInactive
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs mb-5">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
              <TableHeaderCell>Kegiatan</TableHeaderCell>
              <TableHeaderCell>Jenis</TableHeaderCell>
              <TableHeaderCell>Lokasi</TableHeaderCell>
              <TableHeaderCell>Penanggung Jawab</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell className="text-center">Aksi</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  Memuat data...
                </TableCell>
              </TableRow>
            ) : bookings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  Tidak ada data rapat pada kategori ini.
                </TableCell>
              </TableRow>
            ) : (
              bookings.map((item, index) => {
                const badge = STATUS_BADGE[item.status] || {
                  label: item.status || '-',
                  className: 'bg-gray-100 text-gray-700',
                };
                const canDownload = item.status === 'selesai' || item.status === 'dokumentasi';
                const penanggungJawabNama =
                  item.penanggung_jawab?.nama ||
                  item.penanggungJawab?.nama ||
                  (typeof item.penanggung_jawab === 'string' ? item.penanggung_jawab : '') ||
                  item.penanggung_jawab_nip_baru ||
                  '-';
                return (
                  <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <TableCell className="text-center">
                      {(tablePage - 1) * perPage + index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-gray-900 dark:text-white">{item.nama_kegiatan}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {formatDateRange(item.tanggal, item.tanggal_selesai || item.tanggal)}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{item.jenis_rapat}</TableCell>
                    <TableCell>{item.rapat_room?.nama_room || item.zoom_account?.nama_akun || '-'}</TableCell>
                    <TableCell>{penanggungJawabNama}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          intent="view"
                          onClick={() => onView(item)}
                          title="Lihat Detail Rapat"
                          aria-label="Lihat Detail Rapat"
                          leftIcon={<Eye size={16} />}
                        />
                        {canDownload && (
                          <Button
                            intent="submit"
                            onClick={() => onDownloadAll(item)}
                            disabled={downloadingId === item.id}
                            title="Unduh Semua Dokumen (ZIP)"
                            aria-label="Unduh Semua Dokumen (ZIP)"
                            leftIcon={
                              downloadingId === item.id ? (
                                <Loader2 size={16} className="animate-spin text-emerald-600" />
                              ) : (
                                <Download size={16} />
                              )
                            }
                          />
                        )}
                      </div>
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
        totalPages={Math.ceil(tableTotal / perPage)}
        totalItems={tableTotal}
        itemsPerPage={perPage}
        onPageChange={onPageChange}
      />
    </Card>
  );
};

export default MonitoringTable;
