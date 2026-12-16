import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Info,
  Pencil,
  Trash2,
  Send,
  Link as LinkIcon,
  ShieldCheck,
  FileSpreadsheet,
  Download,
  Upload,
  FileText,
  Clock,
  AlertCircle,
  FileCheck,
  Layers,
  Star
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { PERJADIN_ADMIN_ROLES, PERMOHONAN_PENUGASAN_ROLES, ANY_ADMIN_ROLES, SUPERADMIN_ROLES, PERJADIN_VERIFY_ADMIN_ROLES, PERJADIN_PPK_ROLES, PERJADIN_SDM_ROLES } from '../../constants/roles';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { formatDateRange } from '../../lib/dateUtils';
import { permohonanListKey, getPermohonanList, deletePermohonan, downloadPermohonanTemplate, importPermohonan } from '../../services/perjalananDinasService';
import { satkerLookupQuery } from '../../services/satuanKerjaService';

const statusLabels = {
  draft: 'Draft',
  submit: 'Submit',
  approve: 'Approve',
  reject: 'Reject',
  created: 'Finish'
};

const Permohonan = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState(() => searchParams.get('tab') || searchParams.get('status') || '');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const [filterTanggalDibuat, setFilterTanggalDibuat] = useState('');
  const { yearOptions } = useFilterTahunOptions();
  const [isStatusCatatanOpen, setIsStatusCatatanOpen] = useState(false);
  const [statusCatatanTitle, setStatusCatatanTitle] = useState('');
  const [statusCatatanText, setStatusCatatanText] = useState('');
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedPermohonan, setSelectedPermohonan] = useState(null);

  const queryClient = useQueryClient();
  const [page, handlePageChange] = useState(1);
  const [search, setSearch] = useState('');
  const params = { page, per_page: 10, search, sort_by: 'id', sort_order: 'desc', satuan_kerja_kode: filterSatkerId, status: filterStatus, tahun: filterTahun, tanggal_dibuat: filterTanggalDibuat };
  const { data: rawResponse, isFetching: loading, error } = useQuery({
    queryKey: [...permohonanListKey, params],
    queryFn: ({ signal }) => getPermohonanList(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  const payload = rawResponse?.data || rawResponse;
  const paginator = payload?.status !== undefined && payload.data && !Array.isArray(payload.data) ? payload.data : payload;
  const data = error ? [] : Array.isArray(payload) ? payload : paginator?.data || [];
  const pagination = { page, limit: 10, total: error ? 0 : Array.isArray(payload) ? payload.length : paginator?.total || 0, lastPage: error ? 1 : paginator?.last_page || 1 };
  const fetchData = () => queryClient.invalidateQueries({ queryKey: permohonanListKey });
  const handleSearch = (value) => {
    setSearch(value);
    handlePageChange(1);
  };
  useEffect(() => {
    if (error) console.error('DataTable Fetch Error:', error);
  }, [error]);

  const summary = rawResponse?.data?.summary || rawResponse?.summary || {
    total: 0,
    draft: 0,
    submit: 0,
    approve: 0,
    reject: 0,
    created: 0
  };

  const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilterTahun((prev) => {
      const p = String(prev || '').trim();
      if (!p || yearOptions.includes(p)) return p;
      return yearOptions[yearOptions.length - 1];
    });
  }, [yearOptions]);

  useEffect(() => {
    const fetchOptions = async () => {
        try {
            const satkerRes = await queryClient.fetchQuery(satkerLookupQuery({ per_page: 500, active_only: 1 }));
            setSatuanKerjaOptions(satkerRes.data?.data || satkerRes.data || []);

            // Apply Global Satker Filter
            if (user && !checkRole(user, ANY_ADMIN_ROLES)) {
                const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
                if (userSatkerId) {
                    setFilterSatkerId(userSatkerId);
                }
            }
        } catch (error) {
            console.error('Failed to fetch options:', error);
        }
    };
    
    if (user) {
        fetchOptions();
    }
  }, [user]);

  const handleAdd = () => {
    navigate('/penugasan/permohonan/create');
  };

  const handleView = item => {
    navigate(`/penugasan/permohonan/view/${item.slug || item.id}`);
  };

  const handleEdit = item => {
    navigate(`/penugasan/permohonan/edit/${item.slug || item.id}`);
  };

  const handleVerify = item => {
    navigate(`/penugasan/permohonan/verify/${item.slug || item.id}`);
  };

  const handleDelete = async item => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data permohonan "${item.judul}" akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deletePermohonan(item.slug || item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch (error) {
        console.error('Delete failed:', error);
        showAlert.error('Gagal menghapus data');
      }
    }
  };

  const handleCreateSurat = item => {
    navigate(`/penugasan/permohonan/${item.slug || item.id}/create-surat`);
  };

  const handleGoToSuratTugas = item => {
    const slug = item.surat_tugas?.slug || item.surat_tugas_slug || item.surat_tugas_id;
    if (slug) {
      navigate(`/penugasan/surat-tugas/view/${slug}`);
    }
  };

  const handleOpenPelaksana = item => {
    setSelectedPermohonan(item);
    setIsPelaksanaModalOpen(true);
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await downloadPermohonanTemplate();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Template_Import_Permohonan.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Download template failed:', error);
      showAlert.error('Gagal mengunduh template');
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv';
    input.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      try {
        showAlert.loading('Sedang mengimpor data...');
        const response = await importPermohonan(file);
        showAlert.close();
        showAlert.success(response.message || 'Import berhasil');
        fetchData();
      } catch (error) {
        showAlert.close();
        if (error.response?.data?.errors) {
          const errors = error.response.data.errors;
          showAlert.error(errors.join('\n'));
        } else {
          showAlert.error(error.response?.data?.message || 'Gagal mengimpor data');
        }
      }
    };
    input.click();
  };

  const canEditDeleteSubmit = item => {
    if (!user) return false;
    // Admin & Superadmin can always edit
    if (checkRole(user, PERJADIN_ADMIN_ROLES)) return true;

    if (!['draft', 'reject'].includes(item.status)) return false;

    const userNipBaru = user.pegawai?.nip_baru;
    const pembuatNip = item.pembuat?.nip_baru || item.pembuat_nip_baru;
    return !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);
  };

  const canCreateSuratFromRow = item => {
    if (!user) return false;
    if (item.status !== 'approve') return false;
    if (checkRole(user, PERJADIN_ADMIN_ROLES)) return true;
    if (!checkRole(user, PERMOHONAN_PENUGASAN_ROLES)) return false;
    const userNipBaru = user.pegawai?.nip_baru;
    const pembuatNip = item.pembuat?.nip_baru || item.pembuat_nip_baru;
    return !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);
  };

  const handleOpenStatusCatatan = (item) => {
    const statusText = statusLabels[item.status] || item.status || 'Draft';
    setStatusCatatanTitle(`Catatan ${statusText}`);
    setStatusCatatanText(item.status_catatan || '-');
    setIsStatusCatatanOpen(true);
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<FileText size={22} />}
          title="Permohonan Penugasan"
          subtitle="Kelola permohonan penugasan sebelum dibuatkan surat tugas."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Penugasan', to: '#' },
            { label: 'Permohonan', to: '/penugasan/permohonan' }
          ]}
        />

        <Card className="p-5">
          {/* Segmented Status Tabs / Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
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
                label: 'Menunggu Verifikasi',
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
                key: 'created',
                label: 'Selesai',
                count: summary.created,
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
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaOptions}
            user={user}
            searchPlaceholder="Cari judul..."
            extraFilters={
              <>
                <div className="w-full md:w-44">
                  <Input
                    type="date"
                    value={filterTanggalDibuat}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilterTanggalDibuat(val);
                      if (val && filterTahun && !val.startsWith(filterTahun)) {
                        setFilterTahun(val.slice(0, 4));
                      }
                      handlePageChange(1);
                    }}
                    title="Filter Tanggal Permohonan Dibuat"
                    aria-label="Filter Tanggal Permohonan Dibuat"
                  />
                </div>
                <div className="w-full md:w-36">
                  <Select
                    value={filterTahun}
                    onChange={(e) => {
                      setFilterTahun(e.target.value);
                      if (e.target.value && filterTanggalDibuat && !filterTanggalDibuat.startsWith(e.target.value)) {
                        setFilterTanggalDibuat('');
                      }
                      handlePageChange(1);
                    }}
                  >
                    <option value="">Semua Tahun</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            }
            onAdd={handleAdd}
            addButtonLabel="Tambah"
            actionDropdownItems={[
              checkRole(user, SUPERADMIN_ROLES) && {
                key: 'template',
                label: 'Download Template Excel',
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              checkRole(user, SUPERADMIN_ROLES) && {
                key: 'import',
                label: 'Import Data Excel',
                icon: <Upload size={16} className="text-blue-600" />,
                onClick: handleImport,
              },
            ].filter(Boolean)}
          />

          {/* 2. Susunan Kolom Tabel Baru:
              a. no
              b. judul
              c. pelaksana tugas (badge berapa pegawai berapa mitra) -> klik tabel daftar pelaksana
              d. sumber pembebanan
              e. permohonan dibuat (di bawahnya nama pembuat)
              f. status
              g. aksi
          */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                  <TableHeaderCell>Judul</TableHeaderCell>
                  <TableHeaderCell className="text-center">Pelaksana Tugas</TableHeaderCell>
                  <TableHeaderCell>Sumber Pembebanan</TableHeaderCell>
                  <TableHeaderCell>Permohonan Dibuat</TableHeaderCell>
                  <TableHeaderCell className="text-center">Status</TableHeaderCell>
                  <TableHeaderCell className="text-center w-28">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  // Skeleton Loading
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse">
                      <TableCell className="text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto"></div></TableCell>
                      <TableCell><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></TableCell>
                      <TableCell className="text-center"><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-24 mx-auto"></div></TableCell>
                      <TableCell><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></TableCell>
                      <TableCell><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28"></div></TableCell>
                      <TableCell className="text-center"><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-16 mx-auto"></div></TableCell>
                      <TableCell className="text-center"><div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24 mx-auto"></div></TableCell>
                    </TableRow>
                  ))
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400">
                      Tidak ada data ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((item, index) => {
                    const pelaksanas = item.pelaksanas || [];
                    const countPegawai = pelaksanas.filter(
                      (p) => (p.tipe_pelaksana || '').toLowerCase() !== 'mitra'
                    ).length;
                    const countMitra = pelaksanas.filter(
                      (p) => (p.tipe_pelaksana || '').toLowerCase() === 'mitra'
                    ).length;
                    const totalPelaksana = pelaksanas.length;

                    const hasAnggaran =
                      (item.sumber_anggaran && String(item.sumber_anggaran).trim() !== '') ||
                      (item.kode_anggaran && String(item.kode_anggaran).trim() !== '');

                    return (
                      <TableRow key={item.slug || item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        {/* a. No */}
                        <TableCell className="text-center text-gray-500 dark:text-gray-400">
                          {(pagination.page - 1) * pagination.limit + index + 1}
                        </TableCell>

                        {/* b. Judul */}
                        <TableCell>
                          <div className="font-semibold text-gray-900 dark:text-white leading-snug">
                            {item.judul}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {item.satuan_kerja?.nama || item.satuan_kerja_nama || '-'}
                          </div>
                        </TableCell>

                        {/* c. Pelaksana Tugas (Badge berapa pegawai berapa mitra -> klik muncul tabel) */}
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
                            </button>
                          )}
                        </TableCell>

                        {/* d. Sumber Pembebanan */}
                        <TableCell>
                          {!hasAnggaran ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                              Tanpa Pembebanan
                            </span>
                          ) : (
                            <div>
                              <div className="font-medium text-gray-900 dark:text-white text-xs">
                                {item.sumber_anggaran || '-'}
                              </div>
                              {item.kode_anggaran && (
                                <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                  {item.kode_anggaran}
                                </div>
                              )}
                            </div>
                          )}
                        </TableCell>

                        {/* e. Permohonan Dibuat (di bawahnya nama pembuat) */}
                        <TableCell>
                          <div className="font-medium text-gray-900 dark:text-white text-xs">
                            {(item.generated_at || item.created_at)
                              ? new Date(item.generated_at || item.created_at).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })
                              : '-'}
                          </div>
                          <div
                            className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate max-w-[160px]"
                            title={item.pembuat?.nama || '-'}
                          >
                            {item.pembuat?.nama || '-'}
                          </div>
                        </TableCell>

                        {/* f. Status */}
                        <TableCell className="text-center">
                          <div>
                            {(['approve', 'reject'].includes(item.status) && item.status_catatan) ? (
                              <button
                                type="button"
                                onClick={() => handleOpenStatusCatatan(item)}
                                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                                  item.status === 'approve'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-200'
                                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-200'
                                }`}
                                title="Klik untuk melihat catatan"
                              >
                                {statusLabels[item.status] || item.status || 'Draft'}
                              </button>
                            ) : (
                              <span
                                className={`px-2.5 py-1 rounded text-xs font-medium ${
                                  item.status === 'approve'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : item.status === 'reject'
                                    ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                    : item.status === 'submit'
                                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                                    : item.status === 'created'
                                    ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400'
                                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                }`}
                              >
                                {statusLabels[item.status] || item.status || 'Draft'}
                              </span>
                            )}

                            {/* Catatan Penolakan (jika ada) */}
                            {item.status === 'reject' && item.status_catatan && (
                              <div
                                onClick={() => handleOpenStatusCatatan(item)}
                                className="text-[11px] text-red-600 dark:text-red-400 mt-1 max-w-[150px] mx-auto truncate cursor-pointer hover:underline"
                                title={item.status_catatan}
                              >
                                {item.status_catatan}
                              </div>
                            )}

                            {/* Tautan Surat Tugas (jika status created) */}
                            {item.status === 'created' && (item.surat_tugas || item.surat_tugas_id) && (
                              <div
                                onClick={() => handleGoToSuratTugas(item)}
                                className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 max-w-[160px] mx-auto truncate cursor-pointer hover:underline flex items-center justify-center gap-1"
                                title={`Buka Surat Tugas: ${item.surat_tugas?.no_surat || 'Lihat Surat Tugas'}`}
                              >
                                <LinkIcon size={11} className="shrink-0" />
                                <span>{item.surat_tugas?.no_surat || 'Surat Tugas'}</span>
                              </div>
                            )}
                          </div>
                        </TableCell>

                        {/* g. Aksi */}
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              intent="view"
                              onClick={() => handleView(item)}
                              title="Lihat permohonan"
                            >
                              <Info size={18} />
                            </Button>

                            {(checkRole(user, PERJADIN_ADMIN_ROLES) ||
                              (['draft', 'reject'].includes(item.status) && canEditDeleteSubmit(item))) && (
                              <Button
                                intent="delete"
                                onClick={() => handleDelete(item)}
                                title="Hapus permohonan"
                              >
                                <Trash2 size={18} />
                              </Button>
                            )}

                            {canEditDeleteSubmit(item) && (
                              <Button
                                intent="edit"
                                onClick={() => handleEdit(item)}
                                title="Edit permohonan"
                              >
                                <Pencil size={18} />
                              </Button>
                            )}

                            {(() => {
                              if (item.status !== 'submit') return null;
                              const canVerify =
                                checkRole(user, PERJADIN_VERIFY_ADMIN_ROLES) ||
                                (checkRole(user, PERJADIN_PPK_ROLES) && hasAnggaran) ||
                                (checkRole(user, PERJADIN_SDM_ROLES) && !hasAnggaran);
                              if (!canVerify) return null;
                              return (
                                <Button
                                  intent="verify"
                                  onClick={() => handleVerify(item)}
                                  title="Verifikasi permohonan"
                                >
                                  <ShieldCheck size={18} />
                                </Button>
                              );
                            })()}

                            {canCreateSuratFromRow(item) && (
                              <Button
                                intent="submit"
                                onClick={() => handleCreateSurat(item)}
                                title="Buat Surat Tugas"
                              >
                                <Send size={18} />
                              </Button>
                            )}

                            {item.status === 'created' && (item.surat_tugas || item.surat_tugas_id) && (
                              <Button
                                intent="view"
                                onClick={() => handleGoToSuratTugas(item)}
                                title="Lihat Surat Tugas"
                              >
                                <LinkIcon size={18} />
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

      {/* Modal Catatan Status */}
      <Modal
        isOpen={isStatusCatatanOpen}
        onClose={() => setIsStatusCatatanOpen(false)}
        title={statusCatatanTitle}
      >
        <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-200">
          {statusCatatanText}
        </div>
      </Modal>

      {/* Modal Daftar Pelaksana Tugas */}
      <Modal
        isOpen={isPelaksanaModalOpen}
        onClose={() => {
          setIsPelaksanaModalOpen(false);
          setSelectedPermohonan(null);
        }}
        title="Daftar Pelaksana Tugas"
        className="max-w-3xl"
      >
        {selectedPermohonan && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800/70 rounded-xl p-3.5 text-sm space-y-1 border border-gray-100 dark:border-gray-700/60">
              <div className="font-semibold text-gray-900 dark:text-white text-base">
                {selectedPermohonan.judul}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap gap-x-4 gap-y-1 pt-1">
                <span>
                  Satuan Kerja: <span className="font-medium text-gray-700 dark:text-gray-300">{selectedPermohonan.satuan_kerja?.nama || '-'}</span>
                </span>
                <span>
                  Pembuat: <span className="font-medium text-gray-700 dark:text-gray-300">{selectedPermohonan.pembuat?.nama || '-'}</span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 text-sm">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                    <TableHeaderCell>Nama</TableHeaderCell>
                    <TableHeaderCell>Lokasi / Tujuan</TableHeaderCell>
                    <TableHeaderCell>Waktu</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(!selectedPermohonan.pelaksanas || selectedPermohonan.pelaksanas.length === 0) ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-6 text-gray-500 dark:text-gray-400">
                        Tidak ada data pelaksana
                      </TableCell>
                    </TableRow>
                  ) : (
                    selectedPermohonan.pelaksanas.map((p, idx) => {
                      const isMitra = (p.tipe_pelaksana || '').toLowerCase() === 'mitra';
                      const nama = p.pegawai?.nama_gelar || p.pegawai?.nama || p.mitra?.nama || p.nip_nik || '-';
                      const nipNik = p.pegawai?.nip_baru || p.mitra?.nik_nip || p.nip_nik || '-';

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
                          <TableCell className="text-sm text-gray-700 dark:text-gray-300">
                            {p.lokasi_tujuan || '-'}
                          </TableCell>
                          <TableCell className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {formatDateRange(p.tgl_berangkat, p.tgl_pulang)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPelaksanaModalOpen(false);
                  setSelectedPermohonan(null);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default Permohonan;
