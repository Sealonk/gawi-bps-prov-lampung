import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { showAlert } from '../../../../lib/sweetalert';
import { updatePelaksanaStatus } from '../../../../services/perjalananDinasService';
import { useAuth } from '../../../../contexts/AuthContext';
import { DEFAULT_AGENDA_TEMPLATE } from '../constants/agendaTemplate';
import { useLaporanBiaya } from './useLaporanBiaya';
import { useLaporanInitialLoad } from './useLaporanInitialLoad';
import { useLaporanSubmit } from './useLaporanSubmit';
import { useLaporanPelaksanaST } from './useLaporanPelaksanaST';

export { DEFAULT_AGENDA_TEMPLATE };

/**
 * Custom Hook useLaporanForm (Coordinator Hook)
 * Mengorkestrasi alur navigasi wizard laporan perjalanan dinas, form data, dan seluruh sub-hook.
 */
export const useLaporanForm = ({ mode = 'create', laporanId, laporanSlug, initialData, onBack }) => {
  const navigate = useNavigate();
  const params = useParams();
  const { user } = useAuth();
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    surat_tugas_id:
      initialData?.surat_tugas_id ||
      initialData?.surat_tugas?.id ||
      initialData?.suratTugas?.id ||
      '',
    pembuat_laporan_nip_baru: initialData?.pembuat_laporan_nip_baru || '',
    ketua_tim_nip_baru: initialData?.ketua_tim_nip_baru || '',
    agenda: initialData?.agenda || DEFAULT_AGENDA_TEMPLATE,
    status_laporan: initialData?.status_laporan || initialData?.status || 'draft',
  });

  const [selectedST, setSelectedST] = useState(null);
  const [pejabatList, setPejabatList] = useState(['']);
  const [photos, setPhotos] = useState([{ id: null, file: null, caption: '', preview: '' }]);
  const [deletedPhotoIds, setDeletedPhotoIds] = useState([]);
  const [suratTugasOptions, setSuratTugasOptions] = useState([]);
  const [ketuaTimOptions, setKetuaTimOptions] = useState([]);
  const [pelaksanaOptions, setPelaksanaOptions] = useState([]);
  const [pelaksanaChecklist, setPelaksanaChecklist] = useState([]);

  const isAllNotDeparted =
    pelaksanaChecklist.length > 0 && pelaksanaChecklist.every((p) => Number(p.status_kehadiran) === 0);

  // Sub-hook 1: Rincian Biaya
  const biayaState = useLaporanBiaya({ selectedST, pelaksanaOptions, pelaksanaChecklist });
  const { setSelectedPelaksanaId, biayaItems, setBiayaItems } = biayaState;

  // Sub-hook 2: Pemuatan Data Awal & Mode Edit
  useLaporanInitialLoad({
    mode,
    laporanId,
    laporanSlug,
    paramsId: params.id,
    paramsSlug: params.slug,
    initialData,
    setFormData,
    setSelectedST,
    setSuratTugasOptions,
    setKetuaTimOptions,
    setPelaksanaOptions,
    setSelectedPelaksanaId,
    setPelaksanaChecklist,
    setPejabatList,
    setPhotos,
    setDeletedPhotoIds,
    setBiayaItems,
  });

  // Sub-hook 3: Pelaksana & Surat Tugas Helper
  const pelaksanaSTState = useLaporanPelaksanaST({
    suratTugasOptions,
    selectedST,
    setSelectedST,
    setFormData,
    setPelaksanaOptions,
    setSelectedPelaksanaId,
    setBiayaItems,
    setPelaksanaChecklist,
    ketuaTimOptions,
  });
  const { getAkunFromSelectedST } = pelaksanaSTState;

  // Sub-hook 4: Simpan Draft, Pratinjau, dan Submit Laporan
  const submitState = useLaporanSubmit({
    mode,
    laporanId,
    laporanSlug,
    paramsId: params.id,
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
  });
  const { savingDraft, saveDraft } = submitState;

  useEffect(() => {
    const nip = user?.nip_baru || user?.pegawai?.nip_baru;
    if (nip && !formData.pembuat_laporan_nip_baru) {
      setFormData((prev) => ({ ...prev, pembuat_laporan_nip_baru: nip }));
    }
  }, [user, formData.pembuat_laporan_nip_baru]);

  const handlePhotoFileChange = (index, e) => {
    const fileList = e.target?.files || e.dataTransfer?.files;
    const file = fileList && fileList[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showAlert.error('File harus berupa gambar (JPG, PNG, atau sejenisnya)');
      if (e.target) e.target.value = '';
      return;
    }
    if (file.size > 1024 * 1024) {
      showAlert.error('Ukuran setiap foto maksimal 1MB');
      if (e.target) e.target.value = '';
      return;
    }
    const preview = URL.createObjectURL(file);
    setPhotos((prev) => {
      const list = [...prev];
      const existingId = list[index]?.id;
      if (existingId) {
        setDeletedPhotoIds((d) => (d.includes(existingId) ? d : [...d, existingId]));
      }
      list[index] = { id: null, file, preview, caption: list[index]?.caption || '' };
      return list;
    });
  };

  const trySaveDraft = async () => {
    try {
      await saveDraft();
    } catch (e) {
      console.error('Gagal menyimpan draft otomatis:', e);
    }
  };

  const handleNext = async () => {
    if (savingDraft) return;

    if (step === 1) {
      if (!formData.surat_tugas_id) return showAlert.error('Pilih surat tugas terlebih dahulu');
      if (!formData.ketua_tim_nip_baru) return showAlert.error('Pilih ketua tim terlebih dahulu');
      if (pelaksanaChecklist.length === 0) return showAlert.error('Surat tugas belum memiliki pelaksana');

      const missingReason = pelaksanaChecklist.find(
        (p) => Number(p.status_kehadiran) === 0 && (!p.alasan || !p.alasan.trim())
      );
      if (missingReason) {
        showAlert.error(`Mohon tuliskan alasan tidak berangkat untuk ${missingReason.nama}`);
        return;
      }

      try {
        await Promise.all(
          pelaksanaChecklist.map((p) =>
            updatePelaksanaStatus(p.id, { status_kehadiran: p.status_kehadiran, alasan: p.alasan || '' })
          )
        );
      } catch (err) {
        console.error('Gagal memperbarui status kehadiran:', err);
        showAlert.error('Gagal memperbarui status kehadiran pelaksana');
        return;
      }

      await trySaveDraft();
      setStep(isAllNotDeparted ? 4 : 2);
      return;
    }

    if (step === 2) {
      await trySaveDraft();
      setStep(3);
      return;
    }

    if (step === 3) {
      if (String(getAkunFromSelectedST()) === '524113') {
        const hasTransport = biayaItems.some((item) => item.jenis === 'Transport/Taksi Bandara');
        if (!hasTransport) {
          showAlert.error('Akun 524113 wajib memiliki minimal 1 rincian biaya dengan jenis Transport/Taksi Bandara');
          return;
        }
      }
      await trySaveDraft();
      setStep(4);
    }
  };

  const handleBack = async () => {
    if (savingDraft) return;
    await trySaveDraft();

    if (step === 4 && isAllNotDeparted) {
      setStep(1);
    } else if (step > 1) {
      setStep((prev) => prev - 1);
    }
  };

  return {
    navigate,
    step,
    setStep,
    formData,
    setFormData,
    selectedST,
    setSelectedST,
    pejabatList,
    setPejabatList,
    photos,
    setPhotos,
    deletedPhotoIds,
    setDeletedPhotoIds,
    suratTugasOptions,
    pelaksanaOptions,
    pelaksanaChecklist,
    setPelaksanaChecklist,
    isAllNotDeparted,
    handlePhotoFileChange,
    handleNext,
    handleBack,
    ...biayaState,
    ...pelaksanaSTState,
    ...submitState,
  };
};

export default useLaporanForm;
