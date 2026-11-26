import React, { useState } from 'react';
import Card from '@/components/ui/Card';
import SummaryPillTabs from '@/components/ui/SummaryPillTabs';
import TableToolbar from '@/components/ui/TableToolbar';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import Button from '@/components/ui/Button';
import { Eye, Edit, Trash2, CheckCircle2, Clock, XCircle, Plus, FileSpreadsheet, Layers } from 'lucide-react';

/**
 * ============================================================================
 * TABLE & PAGINATION STANDARDS & TEMPLATE GUIDE - GAWI APP
 * ============================================================================
 * Panduan dan template implementasi pill ringkasan, tabel data, toolbar filter,
 * status badge, dan paginasi di GAWI App.
 *
 * STANDAR TABEL & DATA:
 * 1. Selalu gunakan `SummaryPillTabs` tepat di atas `TableToolbar` untuk menampilkan
 *    ringkasan jumlah per status/kategori (dari objek `summary` backend) sekaligus filter cepat.
 * 2. Selalu gunakan `TableToolbar` di atas tabel untuk menyediakan search input & filter dropdown.
 * 3. Input search WAJIB memiliki debounce (300-500ms) agar tidak membebani server/caching.
 * 4. Status data WAJIB ditampilkan dalam badge berwarna konsisten:
 *    - Hijau: Selesai / Disetujui / Aktif (`bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400`)
 *    - Kuning: Menunggu Verifikasi / Draft / Diproses (`bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400`)
 *    - Merah: Ditolak / Dibatalkan / Tidak Hadir (`bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400`)
 *    - Biru: Sedang Berjalan / Terbit (`bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400`)
 * 5. Kolom Aksi WAJIB menggunakan Button dengan `intent` yang sesuai (`view`, `edit`, `delete`) dan berikon.
 * 6. Paginasi WAJIB menyajikan total baris, halaman aktif, dan pilihan limit baris per halaman.
 */
export const TableAndPaginationGuide = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Mock data tabel
  const mockData = [
    {
      id: 1,
      nomor: 'ST-001/1800/2026',
      kegiatan: 'Sosialisasi Sensus Pertanian 2026',
      satker: 'BPS Provinsi Lampung',
      tanggal: '2026-06-10 s.d 2026-06-12',
      status: 'approved',
    },
    {
      id: 2,
      nomor: 'ST-002/1801/2026',
      kegiatan: 'Supervisi Lapangan Survei Harga Produsen',
      satker: 'BPS Kab. Lampung Barat',
      tanggal: '2026-06-15 s.d 2026-06-17',
      status: 'pending',
    },
    {
      id: 3,
      nomor: 'ST-003/1871/2026',
      kegiatan: 'Rapat Koordinasi Evaluasi Inflasi Daerah',
      satker: 'BPS Kota Bandar Lampung',
      tanggal: '2026-06-20',
      status: 'rejected',
    },
  ];

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
            <CheckCircle2 size={12} /> Disetujui
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
            <Clock size={12} /> Menunggu
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
            <XCircle size={12} /> Ditolak
          </span>
        );
      default:
        return <span className="text-xs text-gray-500">-</span>;
    }
  };

  // Contoh objek summary yang dikembalikan backend index() via agregasi SQL
  const mockSummary = {
    total: 48,
    approved: 30,
    pending: 12,
    rejected: 6,
  };

  // Konfigurasi item pill ringkasan untuk SummaryPillTabs
  const summaryPillItems = [
    { key: 'all', label: 'Semua', count: mockSummary.total, icon: <Layers size={14} />, variant: 'emerald' },
    { key: 'approved', label: 'Disetujui', count: mockSummary.approved, icon: <CheckCircle2 size={14} />, variant: 'teal' },
    { key: 'pending', label: 'Menunggu', count: mockSummary.pending, icon: <Clock size={14} />, variant: 'amber' },
    { key: 'rejected', label: 'Ditolak', count: mockSummary.rejected, icon: <XCircle size={14} />, variant: 'rose' },
  ];

  // Handler pergantian pill: ubah filter status dan reset halaman ke 1
  const handleStatusPillChange = (key) => {
    setFilterStatus(key);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Panduan Standar Tabel Data & Paginasi
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Template implementasi SummaryPillTabs, TableToolbar, header kolom, status badge, tombol aksi berikon, dan kontrol paginasi.
        </p>
      </div>

      <Card className="space-y-4">
        {/* 1. SUMMARY PILL TABS (Wajib tepat di atas TableToolbar) */}
        <SummaryPillTabs
          items={summaryPillItems}
          activeKey={filterStatus}
          onChange={handleStatusPillChange}
        />

        {/* 2. TABLE TOOLBAR */}
        <TableToolbar
          searchPlaceholder="Cari berdasarkan nomor surat atau kegiatan..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          filterOptions={[
            { value: 'all', label: 'Semua Status' },
            { value: 'approved', label: 'Disetujui' },
            { value: 'pending', label: 'Menunggu' },
            { value: 'rejected', label: 'Ditolak' },
          ]}
          filterValue={filterStatus}
          onFilterChange={setFilterStatus}
          actionButtons={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                intent="view"
                leftIcon={<FileSpreadsheet size={16} />}
              >
                Ekspor
              </Button>
              <Button
                intent="submit"
                leftIcon={<Plus size={16} />}
              >
                Tambah
              </Button>
            </div>
          }
        />

        {/* 2. TABLE KONTEN */}
        <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
          <Table>
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                <th className="px-4 py-3 w-12 text-center">No</th>
                <th className="px-4 py-3">Nomor Surat</th>
                <th className="px-4 py-3">Nama Kegiatan</th>
                <th className="px-4 py-3">Satuan Kerja</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              {mockData.map((row, idx) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3 text-center text-gray-500">{idx + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{row.nomor}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{row.kegiatan}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{row.satker}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{row.tanggal}</td>
                  <td className="px-4 py-3 text-center">{renderStatusBadge(row.status)}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        size="sm"
                        intent="view"
                        aria-label="Lihat detail"
                        leftIcon={<Eye size={14} />}
                      />
                      <Button
                        size="sm"
                        intent="edit"
                        aria-label="Ubah data"
                        leftIcon={<Edit size={14} />}
                      />
                      <Button
                        size="sm"
                        intent="delete"
                        aria-label="Hapus data"
                        leftIcon={<Trash2 size={14} />}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>

        {/* 3. PAGINATION */}
        <Pagination
          currentPage={currentPage}
          totalPages={5}
          totalItems={48}
          perPage={perPage}
          onPageChange={setCurrentPage}
          onPerPageChange={setPerPage}
        />
      </Card>
    </div>
  );
};

export default TableAndPaginationGuide;
