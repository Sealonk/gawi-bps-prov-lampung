import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Info, 
  Pencil, 
  FileText,
  FileSpreadsheet,
  Upload,
  ClipboardCheck,
  Layers,
  Clock,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Star,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import { formatErrorMessage } from '../../utils/errorHandler';
import { 
  getLaporanList, 
  createLaporan, 
  updateLaporan, 
  exportLaporan, 
  getSuratTugasList,
  generateLaporanWord,
  generateLaporanPdf,
  uploadLaporanFile,
  downloadLaporanFile
} from '../../services/perjalananDinasService';
import { lookupSatuanKerja } from '../../services/satuanKerjaService';
import { useAuth } from '../../contexts/AuthContext';
import { formatDateRange } from '../../lib/dateUtils';
import { checkRole } from '../../utils/roleHelper';
import { ALL_ADMIN_ROLES, SUPERADMIN_ROLES, ADMIN_ROLES, LAPORAN_OPERATOR_ROLES } from '../../constants/roles';
import PdfIcon from '../../components/ui/PdfIcon';
import useDataTable from '../../hooks/useDataTable';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';

/**
 * Menghasilkan label dan class CSS untuk status laporan.
 */
const getStatusMeta = (normalizedStatus, rawStatus) => {
  const baseLabel = rawStatus || '-';
  const status = (normalizedStatus || '').toString().trim();

  if (status === 'create' || status === 'draft') {
    return {
      label: 'Draft',
      className: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
    };
  }

  if (status === 'submit' || status === 'diajukan') {
    return {
      label: 'Diajukan',
      className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
    };
  }

  if (status === 'approve' || status === 'disetujui') {
    return {
      label: 'Disetujui',
      className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
    };
  }

  if (status === 'reject' || status === 'ditolak') {
    return {
      label: 'Perlu Revisi',
      className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-800'
    };
  }

  if (status === 'finish' || status === 'selesai') {
    return {
      label: 'Selesai',
      className: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
    };
  }

  return {
    label: baseLabel,
    className: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  };
};

/**
 * Halaman listing Laporan Perjalanan Dinas beserta filter dan tindakan terkait.
 */
const Laporan = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, hasPermission } = useAuth();
  
  // State
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState(() => searchParams.get('tab') || searchParams.get('status') || '');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const { yearOptions } = useFilterTahunOptions();
  const [suratTugasOptions, setSuratTugasOptions] = useState([]);
  const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
  const [uploadingLaporanFor, setUploadingLaporanFor] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode] = useState('add'); // 'add', 'edit', 'view'
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedLaporan, setSelectedLaporan] = useState(null);
  const [pelaksanaList, setPelaksanaList] = useState([]);
  const [formData, setFormData] = useState({ 
    nomor_laporan: '',
    tanggal_laporan: '',
    nomor_surat_tugas: '',
    ringkasan_kegiatan: '',
    status: 'Draft'
  });
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    nomor_surat_tugas: true,
    tanggal_laporan: true,
    pembuat_laporan: true,
    status_laporan: true
  });

  const extractErrorMessage = async (error) => {
    const data = error?.response?.data;
    if (data && typeof data === 'object' && typeof data.message === 'string') {
      return data.message;
    }
    if (data instanceof Blob) {
      try {
        const text = await data.text();
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && typeof parsed.message === 'string') {
          return parsed.message;
        }
      } catch {
      }
    }
    return error?.message || 'Terjadi kesalahan.';
  };

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilterTahun((prev) => {
      const p = String(prev || '').trim();
      if (!p || yearOptions.includes(p)) return p;
      return yearOptions[yearOptions.length - 1];
    });
  }, [yearOptions]);

  // Fetch Options & Apply Global Satker Filter
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [stRes, satkerRes] = await Promise.all([
          getSuratTugasList({ limit: 100 }),
          lookupSatuanKerja({ per_page: 500, active_only: 1 })
        ]);
        setSuratTugasOptions(stRes.data?.data || stRes.data || []);
        setSatuanKerjaOptions(satkerRes.data?.data || satkerRes.data || []);

        if (user && !checkRole(user, ALL_ADMIN_ROLES)) {
          const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
          if (userSatkerId) {
            setFilterSatkerId(userSatkerId);
          }
        }
      } catch (error) {
        console.error('Failed to fetch options:', error);
      }
    };
    if (user) fetchOptions();
  }, [user]);

  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse,
  } = useDataTable({
    fetchService: getLaporanList,
    initialSort: { key: 'created_at', order: 'desc' },
    filterParams: useMemo(() => ({
      satuan_kerja_kode: filterSatkerId,
      status: filterStatus,
      tahun: filterTahun
    }), [filterSatkerId, filterStatus, filterTahun])
  });

  const summary = rawResponse?.data?.summary || rawResponse?.summary || {
    total: 0,
    draft: 0,
    submit: 0,
    approve: 0,
    reject: 0,
    finish: 0,
  };

  const handleOpenPelaksana = (item) => {
    setSelectedLaporan(item);
    setIsPelaksanaModalOpen(true);
    const suratTugas = item.surat_tugas || item.suratTugas;
    const pelaksanas = suratTugas?.pelaksanas || item.pelaksanas || [];
    setPelaksanaList(pelaksanas);
  };

  const handleExportData = () => setIsExportModalOpen(true);

  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter(key => exportColumns[key]);
      const response = await exportLaporan(selectedColumns);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'data_laporan.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      setIsExportModalOpen(false);
      showAlert.success('Data berhasil diexport');
    } catch (error) {
      console.error('Export failed:', error);
      showAlert.error('Gagal melakukan export data');
    }
  };

  const handleGenerateLaporan = async (item) => {
    try {
      const response = await generateLaporanWord(item.slug);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const rawNoSurat = item.nomor_surat_tugas || item.no_surat_tugas || (item.surat_tugas && (item.surat_tugas.no_surat || item.surat_tugas.nomor_surat)) || `laporan_${item.slug || item.id}`;
      const safeNoSurat = rawNoSurat.toString().trim().replace(/[^\w-]+/g, '_');
      link.setAttribute('download', `Laporan_${safeNoSurat}.docx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Generate laporan Word failed:', error);
      showAlert.error('Gagal generate dokumen laporan');
    }
  };

  const handleUploadLaporan = async (item, file) => {
    const slug = item.slug;
    try {
      setUploadingLaporanFor(item.id);
      const response = await uploadLaporanFile(slug, file);
      const message = response?.message || 'File laporan berhasil diupload.';
      showAlert.success({ title: 'Berhasil', description: message });
      fetchData();
    } catch (error) {
      console.error('Upload laporan failed:', error);
      const message = error?.response?.data?.message || error?.message || 'Gagal mengupload file laporan.';
      showAlert.error({ title: 'Gagal Upload', description: message });
    } finally {
      setUploadingLaporanFor(null);
    }
  };

  const handlePreviewGeneratedPdf = (item) => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
    const token = localStorage.getItem('token') || '';
    const url = `${apiBase}/generations/laporan/${item.slug}/generate-pdf?token=${encodeURIComponent(token)}`;
    window.open(url, '_blank');
  };

  const handlePreviewUploadedPdf = (item) => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
    const token = localStorage.getItem('token') || '';
    const url = `${apiBase}/perjalanan-dinas/laporan/${item.slug}/download?token=${encodeURIComponent(token)}`;
    window.open(url, '_blank');
  };

  const handleAdd = () => navigate('/perjalanan-dinas/laporan/create');
  const handleEdit = (item) => navigate(`/perjalanan-dinas/laporan/edit/${item.slug}`);
  const handleView = (item) => navigate(`/perjalanan-dinas/laporan/view/${item.slug}`);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createLaporan(formData);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateLaporan(formData.slug || formData.id, formData);
        showAlert.success('Data berhasil diperbarui');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Submit failed:', error);
      showAlert.error(formatErrorMessage(error, 'Gagal menyimpan data laporan'));
    }
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<ClipboardCheck size={22} />}
          title="Laporan Perjalanan Dinas"
          subtitle="Kelola data laporan hasil perjalanan dinas."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Perjalanan Dinas', to: '#' },
            { label: 'Laporan', to: '#' }
          ]}
        />

        <Card className="p-5">
          {/* Segmented Status Tabs / Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
            {[
              {
                key: '',
                label: 'Semua',
                count: summary.total,
                icon: <Layers size={14} />,
                activeClass: 'bg-primary text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              },
              {
                key: 'draft',
                label: 'Draft',
                count: summary.draft,
                icon: <Pencil size={14} />,
                activeClass: 'bg-slate-700 text-white dark:bg-slate-600 shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              },
              {
                key: 'submit',
                label: 'Menunggu Persetujuan',
                count: summary.submit,
                icon: <Clock size={14} />,
                activeClass: 'bg-blue-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
              },
              {
                key: 'approve',
                label: 'Disetujui',
                count: summary.approve,
                icon: <ShieldCheck size={14} />,
                activeClass: 'bg-emerald-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
              },
              {
                key: 'reject',
                label: 'Perlu Revisi',
                count: summary.reject,
                icon: <AlertCircle size={14} />,
                activeClass: 'bg-red-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300'
              },
              {
                key: 'finish',
                label: 'Selesai',
                count: summary.finish,
                icon: <FileCheck size={14} />,
                activeClass: 'bg-indigo-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
              }
            ].map((tab) => {
              const isActive = filterStatus === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setFilterStatus(tab.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                    isActive ? tab.activeClass : tab.inactiveClass
                  }`}
                >
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="font-semibold">{tab.label}</span>
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                      isActive ? tab.badgeActiveClass : tab.badgeInactiveClass
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            searchPlaceholder="Cari nomor surat tugas, judul, lokasi..."
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaOptions}
            user={user}
            onAdd={checkRole(user, SUPERADMIN_ROLES) ? handleAdd : null}
            addButtonLabel="Tambah"
            actionDropdownItems={[
              hasPermission('perjalanan-dinas.laporan.export') && {
                key: 'export',
                label: 'Export Data Excel',
                icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                onClick: handleExportData,
              },
            ].filter(Boolean)}
            extraFilters={
              <div className="w-full md:w-36">
                <Select
                  value={filterTahun}
                  onChange={(e) => setFilterTahun(e.target.value)}
                >
                  <option value="">Semua Tahun</option>
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
              </div>
            }
          />

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                  <TableHeaderCell className="w-60">No. &amp; Tanggal Surat Tugas</TableHeaderCell>
                  <TableHeaderCell>Maksud &amp; Lokasi Kegiatan</TableHeaderCell>
                  <TableHeaderCell className="text-center">Pelaksana Tugas</TableHeaderCell>
                  <TableHeaderCell>Tanggal Laporan &amp; Pembuat</TableHeaderCell>
                  <TableHeaderCell className="text-center">Status</TableHeaderCell>
                  <TableHeaderCell className="text-center w-28">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse">
                      <TableCell className="text-center">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-44"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-52"></div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-24 mx-auto"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-20 mx-auto"></div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24 mx-auto"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                      Tidak ada data laporan ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((item, index) => {
                    const suratTugasForRow = item.surat_tugas || item.suratTugas || null;
                    const noSurat = item.nomor_surat_tugas || item.no_surat_tugas || (suratTugasForRow && (suratTugasForRow.no_surat || suratTugasForRow.nomor_surat)) || '-';
                    const tanggalSurat = (suratTugasForRow && suratTugasForRow.tanggal_surat) || (suratTugasForRow && suratTugasForRow.tgl_surat) || null;
                    const tanggalLaporanRaw = item.updated_at || item.tanggal_laporan || item.created_at || null;
                    const tanggalLaporan = tanggalLaporanRaw ? formatDateRange(tanggalLaporanRaw, tanggalLaporanRaw) : '-';
                    const pembuatNama = item.pembuat_laporan_nama || (item.pembuat_laporan && item.pembuat_laporan.nama) || (item.pembuat && item.pembuat.nama) || '-';
                    const hasFileLaporan = !!(item.file_path || item.file_laporan);
                    const rawStatus = item.workflow_status || item.status_laporan || item.status || '';
                    const statusLower = rawStatus.toString().trim().toLowerCase();
                    const { label: statusLabel, className: statusClass } = getStatusMeta(statusLower, rawStatus);
                    const isDraft = statusLower === 'draft' || statusLower === 'create';
                    const isRejected = statusLower === 'reject';

                    const rowPelaksanas = item.pelaksanas || (suratTugasForRow?.pelaksanas) || [];
                    const countPegawai = rowPelaksanas.filter(
                      (p) => (p.tipe_pelaksana || '').toLowerCase() !== 'mitra'
                    ).length;
                    const countMitra = rowPelaksanas.filter(
                      (p) => (p.tipe_pelaksana || '').toLowerCase() === 'mitra'
                    ).length;
                    const totalPelaksana = rowPelaksanas.length;

                    const userNip = user?.nip_baru || user?.pegawai?.nip_baru || null;
                    const isPelaksana = rowPelaksanas.some(p => 
                        (p.nip_nik === userNip || p.pegawai_nip_baru === userNip) && 
                        (p.tipe_pelaksana === 'Organik' || p.type === 'pegawai')
                    );

                    const isAdminOrSuperadmin = checkRole(user, ADMIN_ROLES);
                    const canEdit = (isDraft && (isPelaksana || isAdminOrSuperadmin)) || 
                                    (isRejected && (isPelaksana || isAdminOrSuperadmin)) || 
                                    checkRole(user, SUPERADMIN_ROLES);

                    return (
                      <TableRow key={item.slug || item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        {/* No */}
                        <TableCell className="text-center text-gray-500 dark:text-gray-400">
                          {(pagination.page - 1) * pagination.limit + index + 1}
                        </TableCell>

                        {/* No. & Tanggal Surat Tugas */}
                        <TableCell className="font-medium">
                          <div className="font-semibold text-gray-900 dark:text-white leading-snug">
                            {noSurat}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {tanggalSurat ? formatDateRange(tanggalSurat, tanggalSurat) : '-'}
                          </div>
                          {(suratTugasForRow?.satuan_kerja?.nama || suratTugasForRow?.satuanKerja?.nama) && (
                            <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                              {suratTugasForRow.satuan_kerja?.nama || suratTugasForRow.satuanKerja?.nama}
                            </div>
                          )}
                        </TableCell>

                        {/* Maksud & Lokasi Kegiatan */}
                        <TableCell className="text-gray-600 dark:text-gray-300">
                          <div className="font-semibold text-gray-900 dark:text-white leading-snug">
                            {suratTugasForRow ? suratTugasForRow.tujuan_kegiatan || suratTugasForRow.judul || suratTugasForRow.maksud || '-' : item.tujuan_kegiatan || '-'}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
                            <span className="font-medium text-gray-700 dark:text-gray-300">Lokasi:</span> {suratTugasForRow ? (Array.isArray(suratTugasForRow.lokasi_tujuan) ? suratTugasForRow.lokasi_tujuan.join(', ') : suratTugasForRow.lokasi_tujuan || suratTugasForRow.tujuan || '-') : item.lokasi_tujuan || '-'}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                            <span className="font-medium text-gray-700 dark:text-gray-300">Waktu:</span> {suratTugasForRow ? formatDateRange(suratTugasForRow.tgl_berangkat, suratTugasForRow.tgl_pulang) : '-'}
                          </div>
                        </TableCell>

                        {/* Pelaksana Tugas */}
                        <TableCell className="text-center">
                          {totalPelaksana === 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                              0 Pelaksana
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPelaksana(item)}
                              className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer group"
                              title="Klik untuk melihat daftar pelaksana"
                            >
                              {countPegawai > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                                  {countPegawai} Pegawai
                                </span>
                              )}
                              {countMitra > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 group-hover:bg-purple-200 dark:group-hover:bg-purple-800/60 transition-colors">
                                  {countMitra} Mitra
                                </span>
                              )}
                              {countPegawai === 0 && countMitra === 0 && totalPelaksana > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                                  {totalPelaksana} Pelaksana
                                </span>
                              )}
                            </button>
                          )}
                        </TableCell>

                        {/* Tanggal Laporan & Pembuat */}
                        <TableCell className="text-gray-600 dark:text-gray-300">
                          <div className="font-medium text-gray-900 dark:text-white text-xs">{tanggalLaporan}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Dibuat oleh: <span className="font-medium text-gray-700 dark:text-gray-300">{pembuatNama}</span></div>
                        </TableCell>

                        {/* Status */}
                        <TableCell className="text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusClass}`} title={item.status_catatan || ''}>
                            {statusLabel}
                          </span>
                          {statusLower === 'reject' && item.status_catatan && (
                            <div className="text-xs text-red-600 dark:text-red-400 mt-1 max-w-[200px] truncate mx-auto" title={item.status_catatan}>
                              {item.status_catatan}
                            </div>
                          )}
                        </TableCell>

                        {/* Aksi */}
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {(hasPermission('perjalanan-dinas.laporan.view') || checkRole(user, LAPORAN_OPERATOR_ROLES)) && (
                              <Button intent="view" onClick={() => handleView(item)} title="Lihat Detail" aria-label="Lihat Detail">
                                <Info size={20} />
                              </Button>
                            )}
                            {canEdit && (
                              <Button intent="edit" onClick={() => handleEdit(item)} title="Edit Laporan" aria-label="Edit Laporan">
                                <Pencil size={20} />
                              </Button>
                            )}
                            {(isPelaksana || checkRole(user, SUPERADMIN_ROLES)) && (!isDraft || checkRole(user, SUPERADMIN_ROLES)) && !hasFileLaporan && (
                              <>
                                <Button intent="view" onClick={() => handlePreviewGeneratedPdf(item)} title="Lihat File PDF" aria-label="Lihat File PDF">
                                  <PdfIcon width={20} height={20} />
                                </Button>
                                {checkRole(user, SUPERADMIN_ROLES) && (
                                  <Button intent="submit" onClick={() => handleGenerateLaporan(item)} title="Download Laporan (Word)" aria-label="Download Laporan (Word)">
                                    <FileText size={20} className="text-blue-600" />
                                  </Button>
                                )}
                                <input
                                  id={`laporan-upload-${item.slug || item.id}`}
                                  type="file"
                                  accept="application/pdf"
                                  className="hidden"
                                  onChange={e => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleUploadLaporan(item, file);
                                      e.target.value = '';
                                    }
                                  }}
                                />
                                <Button
                                  intent="submit"
                                  onClick={() => document.getElementById(`laporan-upload-${item.slug || item.id}`).click()}
                                  title="Upload Laporan (PDF Signed)"
                                  aria-label="Upload Laporan (PDF Signed)"
                                  disabled={uploadingLaporanFor === item.id}
                                >
                                  <Upload size={20} />
                                </Button>
                              </>
                            )}
                            {!isDraft && hasFileLaporan && (
                              <Button intent="view" onClick={() => handlePreviewUploadedPdf(item)} title="Lihat File Laporan Uploaded" aria-label="Lihat File Laporan Uploaded">
                                <PdfIcon width={20} height={20} />
                              </Button>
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
            currentPage={pagination.page}
            totalPages={pagination.lastPage}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>
      </div>

      {/* Pelaksana Modal */}
      <Modal
        isOpen={isPelaksanaModalOpen}
        onClose={() => {
          setIsPelaksanaModalOpen(false);
          setSelectedLaporan(null);
          setPelaksanaList([]);
        }}
        title="Daftar Pelaksana Surat Tugas"
        className="max-w-3xl"
      >
        {selectedLaporan && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800/70 rounded-xl p-3.5 text-sm space-y-1.5 border border-gray-100 dark:border-gray-700/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-gray-900 dark:text-white text-base">
                  {selectedLaporan.nomor_surat_tugas || selectedLaporan.no_surat_tugas || selectedLaporan.surat_tugas?.no_surat || '-'}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedLaporan.surat_tugas?.tgl_surat || selectedLaporan.surat_tugas?.tanggal_surat
                    ? formatDateRange(
                        selectedLaporan.surat_tugas?.tgl_surat || selectedLaporan.surat_tugas?.tanggal_surat,
                        selectedLaporan.surat_tugas?.tgl_surat || selectedLaporan.surat_tugas?.tanggal_surat
                      )
                    : '-'}
                </div>
              </div>
              <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {selectedLaporan.surat_tugas?.tujuan_kegiatan || selectedLaporan.surat_tugas?.judul || selectedLaporan.surat_tugas?.maksud || selectedLaporan.tujuan_kegiatan || '-'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-gray-200/60 dark:border-gray-700/60">
                <span>
                  Satuan Kerja: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {selectedLaporan.surat_tugas?.satuan_kerja?.nama || selectedLaporan.surat_tugas?.satuanKerja?.nama || '-'}
                  </span>
                </span>
                <span>
                  Lokasi: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {Array.isArray(selectedLaporan.surat_tugas?.lokasi_tujuan)
                      ? selectedLaporan.surat_tugas.lokasi_tujuan.join(', ')
                      : selectedLaporan.surat_tugas?.lokasi_tujuan || selectedLaporan.surat_tugas?.tujuan || selectedLaporan.lokasi_tujuan || '-'}
                  </span>
                </span>
                <span>
                  Waktu: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {formatDateRange(selectedLaporan.surat_tugas?.tgl_berangkat, selectedLaporan.surat_tugas?.tgl_pulang)}
                  </span>
                </span>
              </div>
            </div>

            {pelaksanaList.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                Tidak ada data pelaksana
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 text-sm">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                      <TableHeaderCell>Nama</TableHeaderCell>
                      <TableHeaderCell>Lokasi / Tujuan</TableHeaderCell>
                      <TableHeaderCell>Waktu</TableHeaderCell>
                      <TableHeaderCell className="text-center">Kehadiran</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pelaksanaList.map((p, idx) => {
                      const isMitra = (p.tipe_pelaksana || '').toLowerCase() === 'mitra';
                      const nama = p.pegawai?.nama_gelar || p.pegawai?.nama || p.mitra?.nama || p.nama || p.nip_nik || '-';
                      const nipNik = p.pegawai?.nip_baru || p.mitra?.nik_nip || p.nip_nik || '-';
                      const lokasiTujuan = p.lokasi_tujuan || selectedLaporan.surat_tugas?.lokasi_tujuan || selectedLaporan.surat_tugas?.tujuan || '-';
                      const waktuText = formatDateRange(
                        p.tgl_berangkat || selectedLaporan.surat_tugas?.tgl_berangkat,
                        p.tgl_pulang || selectedLaporan.surat_tugas?.tgl_pulang
                      );
                      const isHadir = p.status_kehadiran === true || p.status_kehadiran === 1 || p.status_kehadiran === '1';

                      return (
                        <TableRow key={p.id || idx}>
                          <TableCell className="text-center text-gray-500 dark:text-gray-400 text-xs">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900 dark:text-white text-sm">
                                {nama}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                {nipNik}
                              </span>
                              <span
                                className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium ${
                                  isMitra
                                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                                }`}
                              >
                                {p.tipe_pelaksana || 'Organik'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-gray-700 dark:text-gray-300">
                              {Array.isArray(lokasiTujuan) ? lokasiTujuan.join(', ') : lokasiTujuan}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              {waktuText}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                isHadir
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                              }`}
                            >
                              {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPelaksanaModalOpen(false);
                  setSelectedLaporan(null);
                  setPelaksanaList([]);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${modalMode === 'add' ? 'Tambah' : modalMode === 'edit' ? 'Edit' : 'Detail'} Laporan`}
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nomor Laporan <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                required
                disabled={modalMode === 'view'}
                value={formData.nomor_laporan}
                onChange={(e) => setFormData({ ...formData, nomor_laporan: e.target.value })}
                placeholder="Nomor Laporan"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tanggal Laporan <span className="text-red-500">*</span>
              </label>
              <Input
                type="date"
                required
                disabled={modalMode === 'view'}
                value={formData.tanggal_laporan}
                onChange={(e) => setFormData({ ...formData, tanggal_laporan: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nomor Surat Tugas <span className="text-red-500">*</span>
            </label>
            <Select
              required
              disabled={modalMode === 'view'}
              value={formData.nomor_surat_tugas}
              onChange={(e) => setFormData({ ...formData, nomor_surat_tugas: e.target.value })}
            >
              <option value="">Pilih Surat Tugas</option>
              {suratTugasOptions.map(opt => (
                <option key={opt.id} value={opt.nomor_surat}>{opt.nomor_surat} - {opt.judul}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Ringkasan Kegiatan <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              disabled={modalMode === 'view'}
              rows={4}
              value={formData.ringkasan_kegiatan}
              onChange={(e) => setFormData({ ...formData, ringkasan_kegiatan: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white text-sm"
              placeholder="Ringkasan hasil kegiatan..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <Select
              disabled={modalMode === 'view'}
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="Draft">Draft</option>
              <option value="Diajukan">Diajukan</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Perbaikan">Perbaikan</option>
              <option value="Selesai">Submit</option>
            </Select>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            {modalMode !== 'view' && (
              <Button type="submit" variant="primary">
                Simpan
              </Button>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Data Laporan"
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Pilih kolom yang ingin diexport:</p>
          <div className="grid grid-cols-2 gap-3">
            {Object.keys(exportColumns).map((key) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportColumns[key]}
                  onChange={(e) => setExportColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                  {key.replace(/_/g, ' ')}
                </span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setIsExportModalOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleProcessExport} className="bg-primary hover:bg-primary-dark text-white">
              Export
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default Laporan;
