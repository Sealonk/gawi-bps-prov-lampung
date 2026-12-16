import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../../lib/axios';
import { showAlert } from '../../../../lib/sweetalert';
import { getRapatBooking, downloadAllRapatDocuments, deleteRapatBooking } from '../../../../services/rapatService';
import { usePegawaiLookup } from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import {
  RAPAT_ADMIN_ROLES,
  RAPAT_ADMIN_OR_SUPERADMIN_ROLES,
  RAPAT_OPERATOR_TI_ROLES,
  RAPAT_OPERATOR_UMUM_ROLES,
} from '../../../../constants/roles';

/**
 * Custom hook untuk mengelola state dan data detail booking rapat.
 */
export const useBookingDetail = () => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);
  const { data: pegawaiList } = usePegawaiLookup();
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getRapatBooking(slug);
        setBooking(res.data);
      } catch (error) {
        console.error(error);
        showAlert.error('Gagal memuat data detail booking');
        navigate('/rapat/booking');
      } finally {
        setLoading(false);
      }
    };
    if (slug) load();
  }, [slug, navigate]);

  const groupDocs = useCallback((list) => {
    const result = {
      undangan: [],
      daftar_hadir: [],
      notulensi: [],
      dokumentasi: [],
      lainnya: [],
    };
    (list || []).forEach((d) => {
      const key = Object.prototype.hasOwnProperty.call(result, d.jenis_dokumen) ? d.jenis_dokumen : 'lainnya';
      result[key].push(d);
    });
    return result;
  }, []);

  const canSubmit = useCallback(() => {
    if (!booking || booking.status !== 'disetujui') return false;
    if (!user) return false;
    if (checkRole(user, RAPAT_ADMIN_ROLES)) return true;
    const userNipBaru = user?.nip_baru || user?.pegawai?.nip_baru || null;
    if (!userNipBaru) return false;
    const nipA = String(userNipBaru);
    const candidates = [
      booking.pembuat_booking_nip_baru,
      booking.notulis_nip_baru,
      booking.penanggung_jawab_nip_baru,
    ];
    return candidates.some((n) => n && String(n) === nipA);
  }, [booking, user]);

  const canEdit = useCallback(() => {
    if (!booking || !user) return false;
    if (checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES)) return true;
    const userEmail = (user.email || '').toString().trim().toLowerCase();
    const createdBy = (booking.created_by_email || '').toString().trim().toLowerCase();
    const isCreator = !!userEmail && !!createdBy && userEmail === createdBy;
    return isCreator && booking.status === 'draf';
  }, [booking, user]);

  const canDelete = useCallback(() => {
    if (!user) return false;
    if (checkRole(user, RAPAT_ADMIN_ROLES)) return true;
    if (!booking) return false;

    const statusLower = String(booking.status || '').trim().toLowerCase();
    const hasApprovedRecord =
      Array.isArray(booking.approvals) &&
      booking.approvals.some((a) => String(a.status || '').trim().toLowerCase() === 'approve');
    const isApprovedBooking =
      statusLower === 'disetujui' || (statusLower !== 'selesai' && hasApprovedRecord);
    const isOperatorRapat =
      checkRole(user, RAPAT_OPERATOR_TI_ROLES) || checkRole(user, RAPAT_OPERATOR_UMUM_ROLES);

    return isOperatorRapat && isApprovedBooking;
  }, [booking, user]);

  const handleEdit = () => {
    if (!canEdit()) {
      showAlert.error('Anda tidak memiliki izin untuk mengedit booking ini.');
      return;
    }
    navigate(`/rapat/booking/edit/${booking.slug || booking.id}`);
  };

  const handleDelete = async () => {
    if (!canDelete()) {
      showAlert.error('Anda tidak memiliki izin untuk menghapus booking ini.');
      return;
    }
    try {
      const confirm = await showAlert.confirm(
        'Hapus Booking Rapat',
        'Data booking rapat dan data peserta akan dihapus secara permanen. Apakah Anda yakin ingin melanjutkan?'
      );
      if (!confirm) return;
      await deleteRapatBooking(booking.slug || booking.id);
      showAlert.success('Booking rapat berhasil dihapus.');
      navigate('/rapat/booking');
    } catch (e) {
      console.error(e);
      showAlert.error(e?.response?.data?.message || 'Gagal menghapus booking rapat.');
    }
  };

  const handleDownloadDoc = async (docId, fileName) => {
    try {
      const response = await api.get(`/rapat/documents/${docId}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName || `document-${docId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      showAlert.error(error?.response?.data?.message || 'Gagal mengunduh dokumen');
    }
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      const res = await downloadAllRapatDocuments(booking.slug || booking.id);
      const cd = res.headers['content-disposition'] || '';
      let fileName = 'dokumen-rapat.zip';
      const match = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) {
        fileName = match[1].replace(/['"]/g, '');
      }
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      showAlert.error(error?.response?.data?.message || 'Gagal mengunduh ZIP');
    } finally {
      setDownloadingZip(false);
    }
  };

  return {
    navigate,
    booking,
    loading,
    pegawaiList,
    downloadingZip,
    groupedDocs: groupDocs(booking?.documents),
    canSubmit: canSubmit(),
    canEdit: canEdit(),
    canDelete: canDelete(),
    handleEdit,
    handleDelete,
    handleDownloadDoc,
    handleDownloadZip
  };
};
