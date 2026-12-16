import Swal from 'sweetalert2';
import { showAlert } from '../../../../lib/sweetalert';
import { checkRole } from '../../../../utils/roleHelper';
import { PERJADIN_PPK_ROLES } from '../../../../constants/roles';
import { approvePermohonan, rejectPermohonan } from '../../../../services/perjalananDinasService';

/**
 * Custom Hook untuk menangani aksi form Permohonan Penugasan:
 * validasi langkah (step), simpan/submit, approval PPK/Verifikator, dan manipulasi pelaksana.
 */
export const usePermohonanActions = ({
  user,
  navigate,
  effectiveIdOrSlug,
  currentStep,
  formData,
  setFormData,
  pelaksanaList,
  setPelaksanaList,
  setIsPelaksanaModalOpen,
  setSubmitting,
  onSubmit
}) => {
  const canGoNext = () => {
    if (currentStep === 1) {
      return (
        formData.satuan_kerja_kode &&
        formData.judul &&
        formData.tujuan_kegiatan &&
        formData.output_kegiatan
      );
    }
    if (currentStep === 2) {
      return pelaksanaList.length > 0;
    }
    if (currentStep === 3) {
      if (formData.ada_pembebanan === 'tidak') return true;
      return formData.sumber_anggaran && formData.tahun_anggaran && formData.kode_anggaran;
    }
    return true;
  };

  const handleSubmit = async (status) => {
    if (status !== 'draft') {
      const result = await showAlert.confirm(
        'Submit Permohonan?',
        'Apakah Anda yakin akan submit permohonan? Data yang dikirimkan tidak bisa diperbaiki lagi.',
        'Ya, Submit!'
      );
      if (!result.isConfirmed) return;
    }

    setSubmitting(true);
    try {
      const payload = { ...formData, status };
      await onSubmit(payload);
      showAlert.success(status === 'draft' ? 'Permohonan disimpan sebagai draft' : 'Permohonan berhasil disubmit');
      navigate('/penugasan/permohonan');
    } catch (error) {
      console.error('Gagal menyimpan permohonan:', error);
      showAlert.error('Gagal menyimpan permohonan');
    } finally {
      setSubmitting(false);
    }
  };

  const promptCatatanModal = async ({ title, label, placeholder, confirmText, emptyError }) => {
    const result = await Swal.fire({
      title,
      input: 'textarea',
      inputLabel: label,
      inputPlaceholder: placeholder,
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: confirmText,
      cancelButtonText: 'Batal',
      inputValidator: (val) => (!val || !val.trim() ? emptyError : null)
    });
    if (!result.isConfirmed) return { confirmed: false, catatan: null };
    return { confirmed: true, catatan: (result.value || '').trim() };
  };

  const handleApproval = async (newStatus) => {
    if (!effectiveIdOrSlug) return;
    const isPPK = checkRole(user, PERJADIN_PPK_ROLES);
    let catatan = null;

    if (newStatus === 'reject') {
      const modal = await promptCatatanModal({
        title: 'Tolak Permohonan',
        label: 'Catatan Penolakan',
        placeholder: 'Masukkan alasan penolakan...',
        confirmText: 'Ya, Tolak!',
        emptyError: 'Catatan penolakan wajib diisi'
      });
      if (!modal.confirmed) return;
      catatan = modal.catatan;
    } else if (isPPK) {
      const modal = await promptCatatanModal({
        title: 'Approve Permohonan',
        label: 'Catatan Persetujuan',
        placeholder: 'Masukkan catatan persetujuan...',
        confirmText: 'Ya, Approve!',
        emptyError: 'Catatan persetujuan wajib diisi'
      });
      if (!modal.confirmed) return;
      catatan = modal.catatan;
    } else {
      const result = await showAlert.confirm(
        'Approve Permohonan',
        'Permohonan akan disetujui. Lanjutkan?',
        'Ya, Approve!'
      );
      if (!result.isConfirmed) return;
    }

    setSubmitting(true);
    try {
      if (newStatus === 'approve') {
        await approvePermohonan(effectiveIdOrSlug, catatan ? { catatan } : null);
      } else {
        await rejectPermohonan(effectiveIdOrSlug, { catatan });
      }
      showAlert.success(newStatus === 'approve' ? 'Permohonan berhasil di-approve' : 'Permohonan berhasil di-reject');
      navigate('/penugasan/permohonan');
    } catch (error) {
      console.error('Gagal memperbarui status permohonan:', error);
      showAlert.error('Gagal memperbarui status permohonan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavePelaksana = (newItem) => {
    const updated = [...pelaksanaList, newItem];
    setPelaksanaList(updated);
    setFormData((prev) => ({ ...prev, pelaksana: updated }));
    setIsPelaksanaModalOpen(false);
  };

  const handleDeletePelaksana = (index) => {
    const updated = pelaksanaList.filter((_, idx) => idx !== index);
    setPelaksanaList(updated);
    setFormData((prev) => ({ ...prev, pelaksana: updated }));
  };

  const handleSetKetua = (rowIndex, pelaksanaId) => {
    const next = pelaksanaList.map((row, i) =>
      i === rowIndex ? { ...row, is_ketua_tim: true, ketua_pelaksana_id: pelaksanaId } : row
    );
    setPelaksanaList(next);
    setFormData((prev) => ({ ...prev, pelaksana: next }));
  };

  return {
    canGoNext,
    handleSubmit,
    handleApproval,
    handleSavePelaksana,
    handleDeletePelaksana,
    handleSetKetua
  };
};

export default usePermohonanActions;
