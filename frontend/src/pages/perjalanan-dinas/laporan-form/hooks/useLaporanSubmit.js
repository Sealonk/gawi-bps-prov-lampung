import { useState, useCallback } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
  createLaporan,
  updateLaporan,
  generateLaporanPdf,
} from '../../../../services/perjalananDinasService';
import { DEFAULT_AGENDA_TEMPLATE } from './useLaporanForm';

/**
 * Custom Hook useLaporanSubmit
 * Menangani serialisasi FormData, auto-save draft, submit final, dan preview PDF
 */
export const useLaporanSubmit = ({
  mode,
  laporanId,
  laporanSlug,
  paramsId,
  formData,
  pejabatList,
  pelaksanaChecklist,
  biayaItems,
  photos,
  deletedPhotoIds,
  isAllNotDeparted,
  getAkunFromSelectedST,
  navigate,
  onBack,
}) => {
  const [loading, setLoading] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [savedSlug, setSavedSlug] = useState(laporanSlug || null);

  const buildPayload = useCallback((status) => {
    let finalAgenda = formData.agenda || '';
    if (isAllNotDeparted && (!finalAgenda || finalAgenda === DEFAULT_AGENDA_TEMPLATE)) {
      finalAgenda = 'Perjalanan dinas ini tidak dilaksanakan karena seluruh pelaksana tidak berangkat.';
    }

    const payload = new FormData();
    payload.append('surat_tugas_id', formData.surat_tugas_id);
    payload.append('pembuat_laporan_nip_baru', formData.pembuat_laporan_nip_baru);
    payload.append('ketua_tim_nip_baru', formData.ketua_tim_nip_baru);
    payload.append('agenda', finalAgenda);
    payload.append('daftar_pejabat', JSON.stringify(pejabatList.filter((v) => v && v.trim())));
    payload.append('status_laporan', status);

    const pelaksanaStatus = pelaksanaChecklist.map((p) => ({
      id: p.id,
      status_kehadiran: p.status_kehadiran,
      alasan: p.alasan || '',
    }));
    payload.append('pelaksana_checklist', JSON.stringify(pelaksanaStatus));

    const rincianBiaya = biayaItems.map((item, index) => ({
      index,
      pelaksana_id: item.pelaksanaId,
      jenis_biaya: item.jenis,
      jumlah: Number(item.jumlah || 0) || null,
      satuan: Number(item.satuan || 0) || null,
      biaya: Number(item.total || 0),
      keterangan: item.keterangan || '',
      status: false,
    }));
    payload.append('rincian_biaya', JSON.stringify(rincianBiaya));

    const validPhotos = photos.filter((p) => p.file || p.preview);
    const keptFotoIds = validPhotos.filter((p) => p.id).map((p) => p.id);
    payload.append('kept_foto_ids', JSON.stringify(keptFotoIds));
    payload.append('deleted_foto_ids', JSON.stringify(deletedPhotoIds));
    payload.append(
      'fotos_meta',
      JSON.stringify(validPhotos.map((p) => ({ id: p.id || null, caption: p.caption || '' })))
    );

    let fileSlotIndex = 1;
    validPhotos.forEach((item) => {
      if (item.file) {
        payload.append(`foto_${fileSlotIndex}`, item.file);
        payload.append(`foto_${fileSlotIndex}_caption`, item.caption || '');
        fileSlotIndex++;
      }
    });

    biayaItems.forEach((item, biayaIndex) => {
      (item.files || []).forEach((file) => {
        payload.append(`bukti_files[${biayaIndex}][]`, file);
      });
    });

    return payload;
  }, [formData, isAllNotDeparted, pejabatList, pelaksanaChecklist, biayaItems, photos, deletedPhotoIds]);

  const saveDraft = useCallback(async () => {
    if (!formData.surat_tugas_id || !formData.pembuat_laporan_nip_baru || !formData.ketua_tim_nip_baru) {
      return null;
    }
    try {
      setSavingDraft(true);
      const payload = buildPayload('draft');
      const effectiveId = savedSlug || laporanSlug || laporanId || paramsId;
      let result;
      if ((mode === 'edit' || savedSlug) && effectiveId) {
        payload.append('id', effectiveId);
        result = await updateLaporan(effectiveId, payload);
      } else {
        result = await createLaporan(payload);
        if (result?.data?.slug) {
          setSavedSlug(result.data.slug);
        } else if (result?.slug) {
          setSavedSlug(result.slug);
        }
      }
      return result;
    } catch (error) {
      console.error('Save draft failed:', error);
      return null;
    } finally {
      setSavingDraft(false);
    }
  }, [formData, buildPayload, savedSlug, laporanSlug, laporanId, paramsId, mode]);

  const handleSubmit = async (status, isAutoSave = false) => {
    if (!formData.surat_tugas_id) {
      showAlert.error('Pilih surat tugas terlebih dahulu');
      return;
    }
    if (!formData.pembuat_laporan_nip_baru) {
      showAlert.error('Pembuat laporan tidak ditemukan');
      return;
    }
    if (!formData.ketua_tim_nip_baru) {
      showAlert.error('Pilih ketua tim terlebih dahulu');
      return;
    }

    const validPhotos = photos.filter((p) => p.file || p.preview);

    if (!isAllNotDeparted) {
      if (validPhotos.length > 4) {
        showAlert.error('Maksimal 4 foto dokumentasi');
        return;
      }
      const akun = getAkunFromSelectedST();
      if (String(akun) === '524113') {
        const hasTransport = biayaItems.some((item) => item.jenis === 'Transport/Taksi Bandara');
        if (!hasTransport) {
          showAlert.error('Akun 524113 wajib memiliki minimal 1 rincian biaya dengan jenis Transport/Taksi Bandara');
          return;
        }
      }
      if (status !== 'draft') {
        if (validPhotos.length === 0) {
          showAlert.error('Wajib upload minimal 1 foto dokumentasi');
          return;
        }
        const result = await showAlert.confirm(
          'Submit Laporan?',
          'Apakah Anda yakin akan submit laporan? Data yang dikirimkan tidak bisa diperbaiki lagi.',
          'Ya, Submit!'
        );
        if (!result.isConfirmed) return;
      }
    }

    try {
      setLoading(true);
      const payload = buildPayload(status);
      const effectiveId = savedSlug || laporanSlug || laporanId || paramsId;
      let result;
      if ((mode === 'edit' || savedSlug) && effectiveId) {
        payload.append('id', effectiveId);
        result = await updateLaporan(effectiveId, payload);
      } else {
        result = await createLaporan(payload);
      }

      if (!isAutoSave) {
        const message = status === 'draft' ? 'Laporan berhasil disimpan sebagai draft' : 'Laporan berhasil disubmit';
        showAlert.success(message);
        if (onBack) {
          onBack();
        } else {
          navigate('/perjalanan-dinas/laporan');
        }
      }
      return result;
    } catch (error) {
      console.error('Submit laporan error:', error);
      if (!isAutoSave) {
        showAlert.error(error?.response?.data?.message || 'Gagal menyimpan laporan');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewLaporan = async () => {
    let slug = savedSlug || laporanSlug;
    if (!slug) {
      showAlert.error('Simpan draft terlebih dahulu sebelum preview');
      return;
    }
    try {
      setPreviewLoading(true);
      await handleSubmit('draft', true);
      slug = savedSlug || laporanSlug;
      showAlert.loading('Sedang generate PDF...');
      const response = await generateLaporanPdf(slug);
      showAlert.close();
      const blob = new Blob([response.data], { type: response.data.type || 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 60_000);
    } catch (error) {
      showAlert.close();
      console.error('Preview laporan PDF failed:', error);
      showAlert.error({
        title: 'Gagal Preview PDF',
        description: error?.response?.data?.message || 'Gagal generate PDF preview',
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  return {
    loading,
    savingDraft,
    previewLoading,
    savedSlug,
    saveDraft,
    handleSubmit,
    handlePreviewLaporan,
  };
};
