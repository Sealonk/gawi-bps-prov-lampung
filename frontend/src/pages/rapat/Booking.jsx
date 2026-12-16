
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Info,
  Pencil,
  Trash2,
  CheckCircle,
  XCircle,
  Upload,
  Download,
  Video,
  MapPin,
  Calendar,
  Clock,
  Users,
  AlertCircle,
  Layers,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import {
  getRapatBookings,
  deleteRapatBooking,
  verifyRapatBooking,
  downloadAllRapatDocuments,
} from '../../services/rapatService';
import { lookupAkunZoom } from '../../services/akunZoomService';
import { lookupSatuanKerja } from '../../services/satuanKerjaService';
import { lookupPegawai } from '../../services/pegawaiService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { getBookingRoomNames } from '../../utils/rapatRoomHelper';
import { RAPAT_OPERATOR_TI_ROLES, RAPAT_OPERATOR_UMUM_ROLES, RAPAT_ADMIN_ROLES, ANY_ADMIN_ROLES, RAPAT_ADMIN_OR_SUPERADMIN_ROLES } from '../../constants/roles';
import useDataTable from '../../hooks/useDataTable';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { formatDateRange } from '../../lib/dateUtils';

const statusLabels = {
  draf: 'Draf',
  menunggu_approval: 'Menunggu Approval',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  dokumentasi: 'Dokumentasi',
  tindak_lanjut: 'Tindak Lanjut',
  selesai: 'Selesai'
};

const statusColors = {
  draf: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  menunggu_approval: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  disetujui: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  ditolak: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  dokumentasi: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400',
  tindak_lanjut: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  selesai: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  default: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
};

const MONTH_OPTIONS = [
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' }
];

const RapatBooking = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [filterBulan, setFilterBulan] = useState('');
  const [filterTahun, setFilterTahun] = useState('');
  const [filterSatker, setFilterSatker] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [pegawaiList, setPegawaiList] = useState([]);

  // Modal states
  const [verifyModal, setVerifyModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Form states
  const [verifyAction, setVerifyAction] = useState('approve');
  const [verifyCatatan, setVerifyCatatan] = useState('');
  const [verifyZoomLink, setVerifyZoomLink] = useState('');
  const [verifyZoomAccountId, setVerifyZoomAccountId] = useState('');
  const [zoomAccountOptions, setZoomAccountOptions] = useState([]);

  // Role checks
  const isOperatorTI = user && checkRole(user, RAPAT_OPERATOR_TI_ROLES);
  const isOperatorUmum = user && checkRole(user, RAPAT_OPERATOR_UMUM_ROLES);
  const canFilterAllSatker =
    !!user &&
    (checkRole(user, ANY_ADMIN_ROLES) ||
      checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES) ||
      isOperatorTI ||
      isOperatorUmum);

  const userNipBaru = user
    ? (user.nip_baru || user.pegawai?.nip_baru || null)
    : null;

  const canSubmitDokumenFor = (item) => {
    if (!user) return false;
    if (checkRole(user, RAPAT_ADMIN_ROLES)) return true;
    if (!userNipBaru) return false;
    const nipA = String(userNipBaru);
    const candidates = [
      item.pembuat_booking_nip_baru,
      item.notulis_nip_baru,
      item.penanggung_jawab_nip_baru,
    ];
    return candidates.some(n => n && String(n) === nipA);
  };

  const canUploadPeserta = (item) => {
    if (!user) return false;
    if (!userNipBaru) return false;
    const nipA = String(userNipBaru);
    const candidates = [
      item?.pembuat_booking_nip_baru,
      item?.notulis_nip_baru,
    ];
    return candidates.some(n => n && String(n) === nipA);
  };

  const isPesertaKosong = (item) => {
    const jumlah = Number(item?.jumlah_peserta ?? 0);
    const relasi = Array.isArray(item?.peserta) ? item.peserta.length : 0;
    const total = Math.max(jumlah, relasi);
    return total <= 0;
  };

  // Fetch Options & Apply Global Satker Filter
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [satkerSettled, pegawaiSettled, zoomSettled] = await Promise.allSettled([
          lookupSatuanKerja({ per_page: 500, active_only: 1 }),
          lookupPegawai({ per_page: 1000, active_only: 1 }),
          lookupAkunZoom({ per_page: 1000, active_only: 1 })
        ]);
        if (satkerSettled.status === 'fulfilled') {
          const satkerRes = satkerSettled.value;
          const satkerItems = satkerRes?.data?.data || satkerRes?.data || [];
          setSatuanKerjaList([...satkerItems].sort((a, b) =>
            String(a.kode || '').localeCompare(String(b.kode || ''), 'id', { numeric: true })
          ));
        }
        if (pegawaiSettled.status === 'fulfilled') {
          const pegawaiRes = pegawaiSettled.value;
          const pegItems = pegawaiRes?.data?.data || pegawaiRes?.data || [];
          setPegawaiList([...pegItems].sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id')));
        }
        if (zoomSettled.status === 'fulfilled') {
          const zoomRes = zoomSettled.value;
          const zoomItems = zoomRes?.data?.data || zoomRes?.data || (Array.isArray(zoomRes) ? zoomRes : []);
          setZoomAccountOptions([...zoomItems].sort((a, b) =>
            String(a.nama_akun || a.email || '').localeCompare(String(b.nama_akun || b.email || ''), 'id')
          ));
        }

        if (user && !canFilterAllSatker) {
          const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
          if (userSatkerId) {
            setFilterSatker(userSatkerId);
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
    rawResponse
  } = useDataTable({
    fetchService: getRapatBookings,
    filterParams: useMemo(() => ({
      bulan: filterBulan || '',
      tahun: filterTahun || '',
      satuan_kerja_kode: filterSatker,
      status: filterStatus
    }), [filterBulan, filterTahun, filterSatker, filterStatus])
  });

  const { yearOptions } = useFilterTahunOptions();

  const summary = rawResponse?.data?.summary || rawResponse?.summary || {
    total: 0,
    draf: 0,
    menunggu_approval: 0,
    disetujui: 0,
    ditolak: 0,
    dokumentasi: 0,
    tindak_lanjut: 0,
    selesai: 0,
  };

  const handleStatusChange = (status) => {
    setFilterStatus(status);
    handlePageChange(1);
  };

  const handleBulanChange = (val) => {
    setFilterBulan(val);
    handlePageChange(1);
  };

  const handleTahunChange = (val) => {
    setFilterTahun(val);
    handlePageChange(1);
  };

  const handleSatkerChange = (val) => {
    setFilterSatker(val);
    handlePageChange(1);
  };

  const isBookingCreator = (item) => {
    if (!user || !item) return false;
    const userEmail = (user.email || '').toString().trim().toLowerCase();
    const createdBy = (item.created_by_email || '').toString().trim().toLowerCase();
    if (userEmail && createdBy && userEmail === createdBy) return true;
    if (userNipBaru && item.pembuat_booking_nip_baru) {
      if (String(userNipBaru) === String(item.pembuat_booking_nip_baru)) return true;
    }
    if (user.id && item.user_id && String(user.id) === String(item.user_id)) return true;
    if (user.id && item.created_by && String(user.id) === String(item.created_by)) return true;
    return false;
  };

  const canEditBookingItem = (item) => {
    if (!user || !item) return false;
    if (checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES)) return true;
    return isBookingCreator(item) && (item.status === 'draf' || item.status === 'draft');
  };

  const canDeleteBookingItem = (item) => {
    if (!user || !item) return false;
    if (checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES)) return true;

    // Operator TI dan Operator Umum berhak menghapus booking yang sudah di-approve
    // untuk mengantisipasi apabila rapat tidak jadi dilaksanakan
    const statusLower = String(item.status || '').trim().toLowerCase();
    const hasApprovedRecord =
      Array.isArray(item.approvals) &&
      item.approvals.some((a) => String(a.status || '').trim().toLowerCase() === 'approve');
    const isApprovedBooking =
      statusLower === 'disetujui' || (statusLower !== 'selesai' && hasApprovedRecord);
    if ((isOperatorTI || isOperatorUmum) && isApprovedBooking) {
      return true;
    }

    return isBookingCreator(item) && (statusLower === 'draf' || statusLower === 'draft');
  };

  const handleAdd = () => navigate('/rapat/booking/create');
  const handleView = (item) => navigate(`/rapat/booking/view/${item.slug || item.id}`);
  const handleEdit = (item) => navigate(`/rapat/booking/edit/${item.slug || item.id}`);
  const handleSubmit = (item) => navigate(`/rapat/booking/submit/${item.slug || item.id}`);

  const handleDelete = async item => {
    if (!canDeleteBookingItem(item)) {
      showAlert.error('Akses ditolak');
      return;
    }
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data booking "${item.nama_kegiatan}" akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deleteRapatBooking(item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch {
        showAlert.error('Gagal menghapus data');
      }
    }
  };

  const openVerifyModal = (item) => {
    setSelectedBooking(item);
    setVerifyAction('approve');
    setVerifyCatatan('');
    setVerifyZoomLink(item.zoom_link || '');
    setVerifyZoomAccountId(String(item.zoom_account_id ?? ''));
    setVerifyModal(true);
  };

  const handleVerify = async () => {
    if (!verifyAction) {
      showAlert.warning('Pilih aksi approve atau reject');
      return;
    }

    try {
      const payload = {
        action: verifyAction,
        catatan: verifyCatatan,
      };
      if (verifyZoomLink) payload.zoom_link = verifyZoomLink;
      if (verifyZoomAccountId) payload.zoom_account_id = verifyZoomAccountId;

      await verifyRapatBooking(selectedBooking.id, payload);
      showAlert.success('Verifikasi berhasil');
      setVerifyModal(false);
      fetchData();
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal memverifikasi');
    }
  };

  const handleDownloadAll = async (item) => {
    try {
      const response = await downloadAllRapatDocuments(item.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Rapat_${item.nama_kegiatan || 'documents'}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showAlert.success('Download berhasil');
    } catch {
      showAlert.error('Gagal mengunduh dokumen');
    }
  };

  const renderWorkflowButtons = (item) => {
    const buttons = [];

    // Verify buttons (for operators)
    const jenis = String(item.jenis_rapat || '').trim().toLowerCase();
    const status = String(item.status || '').trim().toLowerCase();
    const approvals = Array.isArray(item.approvals) ? item.approvals : [];
    const tiApproved = approvals.some(
      (a) => String(a.jenis_approval || '').trim().toLowerCase() === 'ti' && String(a.status || '').trim().toLowerCase() === 'approve'
    );
    const umumApproved = approvals.some(
      (a) => String(a.jenis_approval || '').trim().toLowerCase() === 'umum' && String(a.status || '').trim().toLowerCase() === 'approve'
    );
    const isVerifiableStatus =
      status === 'draf' || status === 'draft' || status === 'ditolak' || status === 'menunggu_approval';

    const canVerifyTI =
      isOperatorTI &&
      (jenis === 'online' || jenis === 'hybrid') &&
      (isVerifiableStatus || (!tiApproved && status !== 'selesai'));
    const canVerifyUmum =
      isOperatorUmum &&
      (jenis === 'offline' || jenis === 'hybrid') &&
      (isVerifiableStatus || (!umumApproved && status !== 'selesai'));

    if (canVerifyTI || canVerifyUmum) {
      buttons.push(
        <Button
          key="verify"
          intent="verify"
          onClick={() => openVerifyModal(item)}
          title="Verifikasi"
          aria-label="Verifikasi"
        >
          <CheckCircle size={16} />
        </Button>
      );
    }

    // Submit button (for approved bookings)
    if (item.status === 'disetujui' && canSubmitDokumenFor(item)) {
      buttons.push(
        <Button
          key="submit"
          intent="submit"
          onClick={() => handleSubmit(item)}
          title="Submit Dokumen"
          aria-label="Submit Dokumen"
        >
          <Upload size={16} />
        </Button>
      );
    }

    // Download button (for dokumentasi/selesai)
    if (item.status === 'dokumentasi' || item.status === 'selesai') {
      buttons.push(
        <Button
          key="download"
          intent="submit"
          onClick={() => handleDownloadAll(item)}
          title="Download Semua Dokumen"
          aria-label="Download Semua Dokumen"
        >
          <Download size={16} />
        </Button>
      );
    }

    return buttons;
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Calendar size={22} />}
          title="Booking Rapat"
          subtitle="Kelola booking rapat Anda di sini."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '#' },
            { label: 'Booking', to: '/rapat/booking' }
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
                key: 'draf',
                label: 'Draf',
                count: summary.draf,
                icon: <Pencil size={14} />,
                activeClass: 'bg-slate-700 text-white dark:bg-slate-600 shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              },
              {
                key: 'menunggu_approval',
                label: 'Menunggu Approval',
                count: summary.menunggu_approval,
                icon: <Clock size={14} />,
                activeClass: 'bg-amber-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
              },
              {
                key: 'disetujui',
                label: 'Disetujui',
                count: summary.disetujui,
                icon: <CheckCircle size={14} />,
                activeClass: 'bg-blue-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
              },
              {
                key: 'ditolak',
                label: 'Ditolak',
                count: summary.ditolak,
                icon: <XCircle size={14} />,
                activeClass: 'bg-red-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300'
              },
              {
                key: 'dokumentasi',
                label: 'Dokumentasi',
                count: summary.dokumentasi,
                icon: <Upload size={14} />,
                activeClass: 'bg-cyan-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300'
              },
              {
                key: 'tindak_lanjut',
                label: 'Tindak Lanjut',
                count: summary.tindak_lanjut,
                icon: <FileCheck size={14} />,
                activeClass: 'bg-purple-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
              },
              {
                key: 'selesai',
                label: 'Selesai',
                count: summary.selesai,
                icon: <ShieldCheck size={14} />,
                activeClass: 'bg-emerald-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
              }
            ].map((tab) => {
              const isActive = filterStatus === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => handleStatusChange(tab.key)}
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
            searchPlaceholder="Cari kegiatan..."
            onAdd={handleAdd}
            user={user}
            extraFilters={
              <>
                <div className="w-full md:w-40">
                  <Select value={filterBulan} onChange={e => handleBulanChange(e.target.value)}>
                    <option value="">Semua Bulan</option>
                    {MONTH_OPTIONS.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </Select>
                </div>
                <div className="w-full md:w-40">
                  <Select value={filterTahun} onChange={e => handleTahunChange(e.target.value)}>
                    <option value="">Semua Tahun</option>
                    {yearOptions.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </Select>
                </div>
                <div className="w-full md:w-64">
                  <Select
                    value={filterSatker}
                    onChange={e => handleSatkerChange(e.target.value)}
                    disabled={!canFilterAllSatker}
                  >
                    <option value="">Semua Satuan Kerja</option>
                    {satuanKerjaList.map(s => (
                      <option key={s.id ?? s.kode} value={s.kode ?? s.id}>[{s.kode}] {s.nama_satuan_kerja || s.nama}</option>
                    ))}
                  </Select>
                </div>
              </>
            }
          />

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                  <TableHeaderCell>Kegiatan</TableHeaderCell>
                  <TableHeaderCell>Jenis</TableHeaderCell>
                  <TableHeaderCell>Waktu &amp; Lokasi</TableHeaderCell>
                  <TableHeaderCell>Pembuat</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-center">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400">
                      {loading ? 'Sedang memuat data...' : 'Tidak ada data'}
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((item, index) => {
                    const pembuat = (() => {
                      if (item.pembuatBooking?.nama) return item.pembuatBooking.nama;
                      if (item.pembuat_booking_nip_baru && Array.isArray(pegawaiList)) {
                        const p = pegawaiList.find(x => String(x.nip_baru) === String(item.pembuat_booking_nip_baru));
                        if (p?.nama) return p.nama;
                      }
                      return item.created_by_email || '-';
                    })();
                    return (
                    <TableRow key={item.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <TableCell className="text-center">
                        {(pagination.page - 1) * pagination.limit + index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white">{item.nama_kegiatan}</div>
                      </TableCell>
                      <TableCell>
                        {item.jenis_rapat}
                      </TableCell>
                      <TableCell>
                        <div>{formatDateRange(item.tanggal, item.tanggal_selesai || item.tanggal)}</div>
                        <div className="text-xs text-gray-500">{item.waktu_mulai ? String(item.waktu_mulai).slice(0, 5).replace(':', '.') + ' WIB' : '-'} – {item.waktu_selesai ? String(item.waktu_selesai).slice(0, 5).replace(':', '.') + ' WIB' : '-'}</div>
                        <div className="text-xs text-gray-500">{getBookingRoomNames(item) || 'Online'}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white text-sm">{pembuat}</div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${statusColors[item.status] || statusColors.default}`}
                        >
                          {statusLabels[item.status] || item.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          {(() => {
                            const canEdit = canEditBookingItem(item);
                            return (
                              <>
                                {canEdit && (
                                  <Button
                                    intent="edit"
                                    onClick={() => handleEdit(item)}
                                    title="Edit Booking"
                                    aria-label="Edit Booking"
                                  >
                                    <Pencil size={16} />
                                  </Button>
                                )}
                                {canUploadPeserta(item) && isPesertaKosong(item) && (
                                  <Button
                                    intent="info"
                                    onClick={() => navigate(`/rapat/booking/edit/${(item.slug || item.id)}`)}
                                    title="Upload Peserta Rapat"
                                    aria-label="Upload Peserta Rapat"
                                  >
                                    <Upload size={16} />
                                  </Button>
                                )}
                              </>
                            );
                          })()}
                          <Button
                            intent="view"
                            onClick={() => handleView(item)}
                            title="Lihat Detail"
                            aria-label="Lihat Detail"
                          >
                            <Info size={16} />
                          </Button>
                          {renderWorkflowButtons(item)}
                          {canDeleteBookingItem(item) && (
                            <Button
                              intent="delete"
                              onClick={() => handleDelete(item)}
                              title="Hapus Booking"
                              aria-label="Hapus Booking"
                            >
                              <Trash2 size={16} />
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

      {/* Verify Modal */}
      <Modal isOpen={verifyModal} onClose={() => setVerifyModal(false)} title="Verifikasi Booking">
        {selectedBooking && (
          <div className="space-y-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-200">{selectedBooking.nama_kegiatan}</p>
              <p className="text-xs text-blue-700 dark:text-blue-300">
                {formatDateRange(selectedBooking.tanggal, selectedBooking.tanggal_selesai || selectedBooking.tanggal)} | {selectedBooking.waktu_mulai ? String(selectedBooking.waktu_mulai).slice(0, 5).replace(':', '.') + ' WIB' : '-'} – {selectedBooking.waktu_selesai ? String(selectedBooking.waktu_selesai).slice(0, 5).replace(':', '.') + ' WIB' : '-'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aksi</label>
              <Select value={verifyAction} onChange={e => setVerifyAction(e.target.value)}>
                <option value="approve">Approve</option>
                <option value="reject">Reject</option>
              </Select>
            </div>

            {(isOperatorTI && (selectedBooking.jenis_rapat === 'online' || selectedBooking.jenis_rapat === 'hybrid')) && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Akun Zoom <span className="text-red-500">*</span></label>
                  <Select value={verifyZoomAccountId} onChange={e => setVerifyZoomAccountId(e.target.value)}>
                    <option value="">Pilih Akun Zoom</option>
                    {zoomAccountOptions.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        [{acc.satuan_kerja?.kode || acc.kode_satker || '-'}] {acc.nama_akun || acc.email || `Akun ${acc.id}`}
                      </option>
                    ))}
                  </Select>
                  {verifyAction === 'approve' && !verifyZoomAccountId && (
                    <p className="text-xs text-red-500 mt-1">Akun Zoom wajib dipilih saat Approve Online/Hybrid.</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Zoom Link</label>
                  <input
                    type="url"
                    value={verifyZoomLink}
                    onChange={e => setVerifyZoomLink(e.target.value)}
                    placeholder="https://zoom.us/j/..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Catatan</label>
              <textarea
                value={verifyCatatan}
                onChange={e => setVerifyCatatan(e.target.value)}
                rows={3}
                placeholder="Catatan verifikasi..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setVerifyModal(false)}>
                Batal
              </Button>
              <Button
                onClick={handleVerify}
                intent={verifyAction === 'approve' ? 'verify' : 'delete'}
              >
                {verifyAction === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default RapatBooking;
