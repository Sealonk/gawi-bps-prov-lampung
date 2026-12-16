import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { showAlert } from '../../../../lib/sweetalert';
import api from '../../../../lib/axios';
import {
  getLaporanDetail,
  updateRincianBiaya,
  deleteRincianBiaya,
  approveLaporan,
  unapproveLaporan,
  rejectLaporan
} from '../../../../services/perjalananDinasService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { RINCIAN_BIAYA_ROLES, RINCIAN_BIAYA_EDIT_AFTER_FINISH_ROLES } from '../../../../constants/roles';

export const resolvePublicUrl = (value) => {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (/^\/api\/storage\//i.test(url.pathname)) {
        url.pathname = url.pathname.replace(/^\/api\/storage\//i, '/storage/');
        return url.toString();
      }
    } catch {
      return raw;
    }
    return raw;
  }

  const base = String(import.meta.env.VITE_API_BASE_URL || window.location.origin)
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
  const fixed = raw.replace(/^\/api\/storage\//i, '/storage/').replace(/^api\/storage\//i, 'storage/');
  return fixed.startsWith('/') ? `${base}${fixed}` : `${base}/${fixed}`;
};

const mapRincianItem = (item) => {
  const buktiFiles = Array.isArray(item.bukti_file) ? item.bukti_file : [];
  let buktiUrl = item.bukti_url || item.file_url || null;
  if (buktiFiles.length > 0 && item?.id) {
    buktiUrl = `/api/perjalanan-dinas/rincian-biaya/${item.id}/bukti/0/view`;
  } else if (!buktiUrl && buktiFiles.length > 0) {
    const first = buktiFiles[0];
    buktiUrl = typeof first === 'string' ? first : (first?.url || first?.link || first?.path || null);
  }

  let pelaksanaNama = item.pelaksana_nama || item.pelaksana || '-';
  if (!pelaksanaNama && item.pelaksana && typeof item.pelaksana === 'object') {
    const isPegawai = item.pelaksana.tipe_pelaksana === 'Organik' || !!item.pelaksana.pegawai;
    const sumber = isPegawai ? item.pelaksana.pegawai || {} : item.pelaksana.mitra || {};
    pelaksanaNama = sumber.nama_gelar || sumber.nama || pelaksanaNama;
  }

  const jumlahRaw = item.jumlah ?? item.quantity ?? item.jumlah_hari ?? item.jumlah_kali ?? null;
  const satuanRaw = item.satuan ?? item.unit ?? item.unit_amount ?? null;

  return {
    id: item.id,
    pelaksanaId: item.pelaksana_id || item.pegawai_id || item.pelaksana?.id || null,
    pelaksana: pelaksanaNama,
    jenis: item.jenis || item.jenis_biaya || '',
    jumlah: jumlahRaw != null ? Number(jumlahRaw) : null,
    satuan: satuanRaw != null ? Number(satuanRaw) : null,
    keterangan: item.keterangan || '',
    total: item.total || item.nominal || Number(item.biaya) || 0,
    status: !!item.status,
    is_dpr: !!item.is_dpr,
    bukti_url: resolvePublicUrl(buktiUrl),
    created_category: item.created_category || item.createdCategory || ''
  };
};

/**
 * Custom Hook untuk mengelola data, status persetujuan, dan operasi Rincian Biaya Detail.
 */
export const useRincianBiayaDetail = (mode = 'view') => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const isViewMode = mode === 'view';

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [laporan, setLaporan] = useState(null);
  const [rincianList, setRincianList] = useState([]);
  const [isNewBiayaModalOpen, setIsNewBiayaModalOpen] = useState(false);
  const [newBiayaList, setNewBiayaList] = useState([]);
  const [newBiayaForm, setNewBiayaForm] = useState({
    pelaksanaId: '', jenis: '', quantity: '', unitAmount: '', total: 0, keterangan: '', is_dpr: false, files: []
  });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editBiaya, setEditBiaya] = useState(null);
  const [generatingSuratPernyataan, setGeneratingSuratPernyataan] = useState(false);

  const canApprove =
    hasPermission('perjalanan-dinas.rincian-biaya.update') ||
    checkRole(user, RINCIAN_BIAYA_ROLES);
  const canEditRincian =
    hasPermission('perjalanan-dinas.rincian-biaya.update') ||
    checkRole(user, RINCIAN_BIAYA_EDIT_AFTER_FINISH_ROLES);

  const openBuktiPdf = async (url) => {
    const resolved = resolvePublicUrl(url);
    if (!resolved) return;
    try {
      setSaving(true);
      const response = await api.get(resolved, { responseType: 'blob' });
      const blob = response?.data;
      if (!blob) return showAlert.error('File bukti tidak ditemukan');
      const objectUrl = window.URL.createObjectURL(blob);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 15000);
    } catch (error) {
      console.error('Gagal membuka file bukti PDF:', error);
      showAlert.error('Gagal membuka file bukti');
    } finally {
      setSaving(false);
    }
  };

  const fetchDetail = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const data = await getLaporanDetail(slug);
      setLaporan(data);
      const rawRincian = Array.isArray(data.rincian_biaya)
        ? data.rincian_biaya
        : Array.isArray(data.rincian_biayas)
        ? data.rincian_biayas
        : [];
      setRincianList(rawRincian.map(mapRincianItem));
    } catch (error) {
      console.error('Gagal mengambil detail laporan:', error);
      showAlert.error('Gagal mengambil detail laporan');
      navigate('/perjalanan-dinas/rincian-biaya');
    } finally {
      setLoading(false);
    }
  }, [slug, navigate]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const toggleStatus = async (index, value) => {
    const item = rincianList[index];
    if (!item?.id) return;
    try {
      setRincianList((prev) => prev.map((row, i) => (i === index ? { ...row, status: value } : row)));
      await updateRincianBiaya(item.id, { status: value });
    } catch (error) {
      console.error('Gagal mengubah status rincian:', error);
      showAlert.error('Gagal mengubah status');
      fetchDetail();
    }
  };

  /**
   * Mengubah pilihan apakah item biaya (Transport / E-Toll) dimasukkan ke Daftar Pengeluaran Riil (DPR).
   */
  const toggleDpr = async (itemId, checked) => {
    if (!itemId) return;
    try {
      setRincianList((prev) => prev.map((row) => (row.id === itemId ? { ...row, is_dpr: checked } : row)));
      await updateRincianBiaya(itemId, { is_dpr: checked });
    } catch (error) {
      console.error('Gagal mengubah status DPR:', error);
      showAlert.error('Gagal menyimpan pilihan DPR');
      fetchDetail();
    }
  };

  const handleApproveLaporan = async () => {
    if (!laporan || !slug) return;
    if (rincianList.length > 0 && !rincianList.every((r) => r.status)) {
      showAlert.error({ title: 'Tidak dapat approve laporan', description: 'Masih ada rincian biaya yang belum di-approve.' });
      return;
    }
    try {
      setSaving(true);
      await approveLaporan(slug);
      showAlert.success({ title: 'Laporan berhasil di-approve', description: 'Semua rincian biaya telah disetujui.' });
      fetchDetail();
    } catch (error) {
      console.error('Gagal approve laporan:', error);
      showAlert.error('Gagal meng-approve laporan');
    } finally {
      setSaving(false);
    }
  };

  const handleUnapproveLaporan = async () => {
    if (!laporan || !slug) return;
    const result = await showAlert.confirm(
      'Batalkan approve laporan?',
      'Status laporan akan kembali ke submit dan rincian biaya bisa diedit/di-approve ulang.'
    );
    if (!result.isConfirmed) return;
    try {
      setSaving(true);
      await unapproveLaporan(slug);
      showAlert.success('Approve laporan dibatalkan');
      fetchDetail();
    } catch (error) {
      console.error('Gagal membatalkan approve:', error);
      showAlert.error('Gagal membatalkan approve laporan');
    } finally {
      setSaving(false);
    }
  };

  const handleRejectLaporan = async () => {
    if (!laporan || !slug) return;
    const result = await Swal.fire({
      title: 'Kembalikan Laporan ke Pelaksana',
      input: 'textarea',
      inputLabel: 'Alasan Pengembalian',
      inputPlaceholder: 'Masukkan alasan pengembalian laporan...',
      showCancelButton: true,
      confirmButtonText: 'Ya, Kembalikan!',
      cancelButtonText: 'Batal',
      inputValidator: (value) => (!value?.trim() ? 'Alasan pengembalian wajib diisi' : null)
    });
    if (!result.isConfirmed) return;
    try {
      setSaving(true);
      await rejectLaporan(slug, result.value.trim());
      showAlert.success('Laporan dikembalikan ke pelaksana');
      fetchDetail();
    } catch (error) {
      console.error('Gagal mengembalikan laporan:', error);
      showAlert.error('Gagal mengembalikan laporan');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBackendRincian = async (rincianId) => {
    if (!rincianId) return;
    const result = await showAlert.confirm('Hapus rincian biaya?', 'Data rincian biaya akan dihapus permanen.');
    if (!result.isConfirmed) return;
    try {
      setSaving(true);
      await deleteRincianBiaya(rincianId);
      showAlert.success('Rincian biaya berhasil dihapus');
      fetchDetail();
    } catch (error) {
      console.error('Gagal menghapus rincian biaya:', error);
      showAlert.error('Gagal menghapus rincian biaya');
    } finally {
      setSaving(false);
    }
  };

  return {
    slug, navigate, user, isViewMode, loading, saving, setSaving,
    laporan, rincianList, setRincianList, isNewBiayaModalOpen, setIsNewBiayaModalOpen,
    newBiayaList, setNewBiayaList, newBiayaForm, setNewBiayaForm,
    isEditModalOpen, setIsEditModalOpen, editBiaya, setEditBiaya,
    generatingSuratPernyataan, setGeneratingSuratPernyataan,
    canApprove, canEditRincian, openBuktiPdf, fetchDetail, toggleStatus, toggleDpr,
    handleApproveLaporan, handleUnapproveLaporan, handleRejectLaporan, handleDeleteBackendRincian
  };
};

export default useRincianBiayaDetail;
