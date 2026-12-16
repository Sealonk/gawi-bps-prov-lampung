import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getRapatBookings,
  deleteRapatBooking,
  verifyRapatBooking,
  downloadAllRapatDocuments,
} from '../../../services/rapatService';
import { getAkunZoomList } from '../../../services/akunZoomService';
import { useAuth } from '../../../contexts/AuthContext';
import { checkRole } from '../../../utils/roleHelper';
import { RAPAT_OPERATOR_TI_ROLES, RAPAT_OPERATOR_UMUM_ROLES, RAPAT_ADMIN_ROLES, ANY_ADMIN_ROLES, RAPAT_ADMIN_OR_SUPERADMIN_ROLES } from '../../../constants/roles';
import useDataTable from '../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../hooks/useFilterTahunOptions';
import { useSatkerLookup, usePegawaiLookup } from '../../../hooks/useMasterLookups';
import { showAlert } from '../../../lib/sweetalert';

export const statusLabels = {
  draf: 'Draf',
  menunggu_approval: 'Menunggu Approval',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  dokumentasi: 'Dokumentasi',
  tindak_lanjut: 'Tindak Lanjut',
  selesai: 'Selesai'
};

export const statusColors = {
  draf: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  menunggu_approval: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  disetujui: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  ditolak: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  dokumentasi: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400',
  tindak_lanjut: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  selesai: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  default: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
};

/**
 * Custom Hook useRapatBookingList
 * Mengelola state daftar booking rapat, filter satker, tahun, dan aksi verifikasi
 */
export const useRapatBookingList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [filterTahun, setFilterTahun] = useState('');
  const [filterSatker, setFilterSatker] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const { data: satuanKerjaList } = useSatkerLookup({ sortByKode: true });
  const { data: rawPegawaiList } = usePegawaiLookup();
  const pegawaiList = useMemo(
    () => [...rawPegawaiList].sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id')),
    [rawPegawaiList]
  );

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
  const canDeleteBooking = user && checkRole(user, RAPAT_ADMIN_ROLES);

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

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const zoomRes = await getAkunZoomList({ per_page: 1000, active_only: 1 });
        const zoomItems = zoomRes?.data?.data || zoomRes?.data || (Array.isArray(zoomRes) ? zoomRes : []);
        setZoomAccountOptions([...zoomItems].sort((a, b) =>
          String(a.nama_akun || a.email || '').localeCompare(String(b.nama_akun || b.email || ''), 'id')
        ));

        if (user && !checkRole(user, ANY_ADMIN_ROLES)) {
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
    fetchData
  } = useDataTable({
    fetchService: getRapatBookings,
    filterParams: useMemo(() => ({
      tahun: filterTahun || '',
      satuan_kerja_kode: filterSatker,
      status: filterStatus
    }), [filterTahun, filterSatker, filterStatus])
  });

  const { yearOptions } = useFilterTahunOptions();

  const canEditBookingItem = (item) => {
    if (!user) return false;
    if (checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES)) return true;
    const userEmail = (user.email || '').toString().trim().toLowerCase();
    const createdBy = (item?.created_by_email || '').toString().trim().toLowerCase();
    const isCreator = !!userEmail && !!createdBy && userEmail === createdBy;
    return isCreator && item.status === 'draf';
  };

  const handleAdd = () => navigate('/rapat/booking/create');
  const handleView = (item) => navigate(`/rapat/booking/view/${item.slug || item.id}`);
  const handleEdit = (item) => navigate(`/rapat/booking/edit/${item.slug || item.id}`);
  const handleSubmit = (item) => navigate(`/rapat/booking/submit/${item.slug || item.id}`);

  const handleDelete = async (item) => {
    if (!canDeleteBooking) {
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

  return {
    user,
    data,
    loading,
    search,
    pagination,
    filterTahun,
    setFilterTahun,
    filterSatker,
    setFilterSatker,
    filterStatus,
    setFilterStatus,
    satuanKerjaList,
    zoomAccountOptions,
    yearOptions,
    verifyModal,
    setVerifyModal,
    selectedBooking,
    verifyAction,
    setVerifyAction,
    verifyCatatan,
    setVerifyCatatan,
    verifyZoomLink,
    setVerifyZoomLink,
    verifyZoomAccountId,
    setVerifyZoomAccountId,
    isOperatorTI,
    isOperatorUmum,
    canDeleteBooking,
    canEditBookingItem,
    canSubmitDokumenFor,
    canUploadPeserta,
    isPesertaKosong,
    handleSearch,
    handlePageChange,
    handleAdd,
    handleView,
    handleEdit,
    handleSubmit,
    handleDelete,
    openVerifyModal,
    handleVerify,
    handleDownloadAll
  };
};
