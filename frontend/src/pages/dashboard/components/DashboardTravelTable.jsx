import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import PdfIcon from '../../../components/ui/PdfIcon';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';

/**
 * DashboardTravelTable Component
 * 
 * Menampilkan tabel pelaksana perjalanan dinas dan penugasan hari ini.
 */
const DashboardTravelTable = ({
  items = [],
  pagination,
  setPagination,
  title,
  badgeText,
  badgeClass,
  seeAllLink,
  onOpenPelaksana,
  onPreviewPdf
}) => {
  const navigate = useNavigate();
  const total = items.length;
  const startIndex = (pagination.page - 1) * pagination.limit;
  const pageItems = items.slice(startIndex, startIndex + pagination.limit);

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </h3>
          {badgeText && (
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}>
              {badgeText}
            </span>
          )}
        </div>
        <Button
          variant="link"
          size="sm"
          className="text-primary hover:text-primary/80 font-semibold"
          onClick={() => navigate(seeAllLink || '/penugasan/surat-tugas')}
        >
          Lihat Semua
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700/60">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
              <TableHeaderCell className="min-w-[200px]">Surat Tugas</TableHeaderCell>
              <TableHeaderCell>Tujuan & Waktu</TableHeaderCell>
              <TableHeaderCell className="text-center min-w-[140px]">Pelaksana</TableHeaderCell>
              <TableHeaderCell className="text-center w-28">Berkas</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pageItems.length > 0 ? (
              pageItems.map((item, index) => {
                const totalPelaksana = (item.countPegawai || 0) + (item.countMitra || 0) || (item.pelaksanaList?.length || 0);
                return (
                  <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <TableCell className="text-center text-xs text-gray-500">
                      {startIndex + index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-gray-900 dark:text-white text-sm">
                        {item.nomorSurat || '-'}
                      </div>
                      {item.satuanKerjaNama && (
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {item.satuanKerjaNama}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.tujuanKegiatan || '-'}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Waktu: {item.tanggalBerangkat && item.tanggalPulang ? `${item.tanggalBerangkat} - ${item.tanggalPulang}` : '-'}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <button
                        type="button"
                        onClick={() => onOpenPelaksana(item)}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-xs font-medium cursor-pointer"
                        title="Klik untuk melihat detail pelaksana"
                      >
                        {totalPelaksana} Pelaksana
                      </button>
                    </TableCell>
                    <TableCell className="text-center">
                      {item.hasFile ? (
                        <button
                          type="button"
                          onClick={() => onPreviewPdf(item.slug || item.suratTugasId, item.nomorSurat)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg cursor-pointer"
                        >
                          <PdfIcon className="w-4 h-4" />
                          <span>PDF</span>
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">Belum E-TTD</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-gray-500">
                  Tidak ada kegiatan dinas yang sedang berlangsung hari ini.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {total > pagination.limit && (
        <Pagination
          currentPage={pagination.page}
          totalPages={Math.ceil(total / pagination.limit)}
          totalItems={total}
          itemsPerPage={pagination.limit}
          onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          className="mt-4"
        />
      )}
    </Card>
  );
};

export default DashboardTravelTable;
