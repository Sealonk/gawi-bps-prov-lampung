import React from 'react';
import PropTypes from 'prop-types';
import {
  Eye,
  Pencil,
  Trash2,
  CheckCircle,
  Download,
  ChevronUp,
  ChevronDown,
  Plus,
  FileSpreadsheet,
  FolderArchive
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import TableToolbar from '../../components/ui/TableToolbar';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import {
  useDokumenPage,
  JENIS_LABELS,
  STATUS_STYLES,
  STATUS_LABELS,
  MONTHS_OPTIONS
} from './hooks/useDokumenPage';

const SORTABLE_COLUMNS = [
  { key: 'nomor', label: 'Nomor' },
  { key: 'tanggal', label: 'Tanggal' },
  { key: 'judul', label: 'Judul' }
];

/**
 * Halaman Daftar Arsip Dokumen berdasarkan kategori jenis arsip.
 */
const DokumenPage = ({ jenis }) => {
  const {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterTahun,
    setFilterTahun,
    filterBulan,
    setFilterBulan,
    satuanKerjaList,
    yearOptions,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    handleDelete
  } = useDokumenPage(jenis);

  const labelJenis = JENIS_LABELS[jenis] || jenis;
  const totalPages = pagination.lastPage || Math.ceil(pagination.total / pagination.limit);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<FolderArchive size={22} />}
          title={labelJenis}
          subtitle={`Kelola arsip ${labelJenis.toLowerCase()} di sini.`}
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Arsip', to: '#' },
            { label: 'Pengajuan', to: '#' },
            { label: labelJenis }
          ]}
        />

        <Card className="p-5">
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList}
            user={user}
            actionDropdownLabel="Aksi"
            actionDropdownItems={[
              {
                key: 'add',
                label: `Tambah ${JENIS_LABELS[jenis] || 'Arsip'}`,
                icon: <Plus size={16} className="text-emerald-600" />,
                onClick: () => showAlert.info({ title: 'Fitur', description: 'Form tambah arsip akan segera hadir' })
              },
              {
                key: 'export',
                label: 'Export Data',
                icon: <FileSpreadsheet size={16} className="text-blue-600" />,
                onClick: () => showAlert.info({ title: 'Fitur', description: 'Export data akan segera hadir' })
              }
            ]}
            extraFilters={
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto">
                <div className="w-full sm:w-36">
                  <Select value={filterTahun} onChange={(e) => setFilterTahun(e.target.value)}>
                    <option value="">Semua Tahun</option>
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </Select>
                </div>
                <div className="w-full sm:w-40">
                  <Select value={filterBulan} onChange={(e) => setFilterBulan(e.target.value)}>
                    {MONTHS_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </Select>
                </div>
              </div>
            }
          />

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs text-sm">
            <Table>
              <TableHead className="bg-slate-100/90 dark:bg-gray-800">
                <TableRow>
                  <TableHeaderCell className="w-12 text-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                    No
                  </TableHeaderCell>
                  {SORTABLE_COLUMNS.map((col) => (
                    <TableHeaderCell
                      key={col.key}
                      className="cursor-pointer hover:bg-slate-200/70 dark:hover:bg-gray-700/70 transition-colors text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300"
                      onClick={() => handleSort(col.key)}
                    >
                      <div className="flex items-center gap-2">
                        {col.label}
                        {sort.key === col.key && (sort.order === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
                      </div>
                    </TableHeaderCell>
                  ))}
                  <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                    Satker
                  </TableHeaderCell>
                  <TableHeaderCell className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                    Status
                  </TableHeaderCell>
                  <TableHeaderCell className="text-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                    Aksi
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse">
                      {Array.from({ length: 7 }).map((__, i) => (
                        <TableCell key={i}>
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded" style={{ width: i === 0 ? '2rem' : i === 6 ? '6rem' : '8rem' }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400">
                      Tidak ada data ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((item, index) => (
                    <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <TableCell className="text-center">
                        {(pagination.page - 1) * pagination.limit + index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white">{item.nomor || '-'}</div>
                      </TableCell>
                      <TableCell>
                        {item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{item.judul}</TableCell>
                      <TableCell>{item.satuan_kerja?.nama || item.satuan_kerja_kode}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[item.status] || ''}`}>
                          {STATUS_LABELS[item.status] || item.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button intent="view" title="Lihat" aria-label="Lihat" onClick={() => showAlert.info({ title: 'Detail', description: `Detail arsip: ${item.judul}` })}>
                            <Eye size={17} />
                          </Button>
                          <Button intent="edit" title="Edit" aria-label="Edit" onClick={() => showAlert.info({ title: 'Edit', description: `Edit arsip: ${item.judul}` })}>
                            <Pencil size={17} />
                          </Button>
                          <Button intent="delete" title="Hapus" aria-label="Hapus" onClick={() => handleDelete(item)}>
                            <Trash2 size={17} />
                          </Button>
                          <Button intent="view" title="Verifikasi" aria-label="Verifikasi" onClick={() => showAlert.info({ title: 'Verifikasi', description: `Verifikasi arsip: ${item.judul}` })}>
                            <CheckCircle size={17} />
                          </Button>
                          <Button intent="view" title="Download" aria-label="Download" onClick={() => showAlert.info({ title: 'Download', description: `Download arsip: ${item.judul}` })}>
                            <Download size={17} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={totalPages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>
      </div>
    </Layout>
  );
};

DokumenPage.propTypes = {
  jenis: PropTypes.string.isRequired
};

export default DokumenPage;
