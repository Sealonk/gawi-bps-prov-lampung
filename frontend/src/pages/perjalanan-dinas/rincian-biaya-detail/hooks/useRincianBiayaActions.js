import {
  createRincianBiaya,
  finishLaporan,
  updateRincianBiaya
} from '../../../../services/perjalananDinasService';
import { showAlert } from '../../../../lib/sweetalert';
import { formatErrorMessage } from '../../../../utils/errorHandler';

/**
 * Custom Sub-Hook untuk aksi tambah, edit, dan simpan/selesaikan
 * pada halaman Rincian Biaya Detail.
 */
export const useRincianBiayaActions = ({
  slug,
  navigate,
  laporan,
  pelaksanas,
  rincianList,
  isFinished,
  newBiayaList,
  setNewBiayaList,
  newBiayaForm,
  setNewBiayaForm,
  setIsNewBiayaModalOpen,
  editBiaya,
  setEditBiaya,
  setIsEditModalOpen,
  setSaving,
  fetchDetail
}) => {
  const handleAddNewBiaya = () => {
    const qty = Number(newBiayaForm.quantity || 0);
    const unit = Number(newBiayaForm.unitAmount || 0);
    if (!newBiayaForm.pelaksanaId || !newBiayaForm.jenis || qty < 1 || unit <= 0) {
      showAlert.error('Lengkapi pelaksana, jenis biaya, jumlah, dan satuan.');
      return;
    }
    const pel = pelaksanas.find((p) => String(p.id) === String(newBiayaForm.pelaksanaId));
    setNewBiayaList((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        pelaksanaId: newBiayaForm.pelaksanaId,
        pelaksanaNama: pel?.nama || pel?.name || '-',
        jenis: newBiayaForm.jenis,
        quantity: qty,
        unitAmount: unit,
        total: qty * unit,
        keterangan: newBiayaForm.keterangan || '',
        is_dpr: newBiayaForm.jenis === 'Penginapan 30%' ? true : !!newBiayaForm.is_dpr,
        files: newBiayaForm.files || []
      }
    ]);
    setNewBiayaForm({ pelaksanaId: '', jenis: '', quantity: '', unitAmount: '', total: 0, keterangan: '', is_dpr: false, files: [] });
    setIsNewBiayaModalOpen(false);
  };

  const handleSaveAll = async () => {
    if (!laporan || !slug) return;
    try {
      setSaving(true);
      for (const item of newBiayaList) {
        const formData = new FormData();
        formData.append('laporan_id', String(laporan.laporan_id || laporan.id));
        formData.append('pelaksana_id', String(item.pelaksanaId));
        formData.append('jenis_biaya', item.jenis || '');
        formData.append('jumlah', String(item.quantity || 0));
        formData.append('satuan', String(item.unitAmount || 0));
        formData.append('biaya', String(item.total || 0));
        formData.append('keterangan', item.keterangan || '');
        formData.append('status', '1');
        formData.append('is_dpr', item.is_dpr ? '1' : '0');
        if (Array.isArray(item.files) && item.files.length > 0) {
          formData.append('bukti_file', item.files[0]);
        }
        await createRincianBiaya(formData);
      }
      if (!isFinished) {
        await finishLaporan(slug);
      }
      showAlert.success('Laporan rincian biaya berhasil diselesaikan.');
      navigate('/perjalanan-dinas/rincian-biaya');
    } catch (error) {
      console.error('Gagal menyelesaikan laporan:', error);
      showAlert.error(formatErrorMessage(error, 'Gagal menyelesaikan laporan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEditBackend = (id) => {
    const item = rincianList.find((r) => r.id === id);
    if (!item) return;
    setEditBiaya({
      source: 'backend',
      id: item.id,
      pelaksanaId: item.pelaksanaId ? String(item.pelaksanaId) : '',
      jenis: item.jenis || '',
      quantity: item.jumlah != null ? String(item.jumlah) : '',
      unitAmount: item.satuan != null ? String(item.satuan) : '',
      total: Number(item.total || 0),
      keterangan: item.keterangan || '',
      is_dpr: !!item.is_dpr
    });
    setIsEditModalOpen(true);
  };

  const handleOpenEditNew = (id) => {
    const item = newBiayaList.find((r) => r.id === id);
    if (!item) return;
    setEditBiaya({
      source: 'new',
      id: item.id,
      pelaksanaId: item.pelaksanaId ? String(item.pelaksanaId) : '',
      jenis: item.jenis || '',
      quantity: item.quantity != null ? String(item.quantity) : '',
      unitAmount: item.unitAmount != null ? String(item.unitAmount) : '',
      total: Number(item.total || 0),
      keterangan: item.keterangan || '',
      is_dpr: !!item.is_dpr
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEditBiaya = async () => {
    if (!editBiaya) return;
    const qty = Number(editBiaya.quantity || 0);
    const unit = Number(editBiaya.unitAmount || 0);
    const resolvedDpr = editBiaya.jenis === 'Penginapan 30%' ? true : !!editBiaya.is_dpr;

    if (editBiaya.source === 'backend') {
      try {
        setSaving(true);
        await updateRincianBiaya(editBiaya.id, {
          pelaksana_id: editBiaya.pelaksanaId,
          jenis_biaya: editBiaya.jenis,
          jumlah: qty,
          satuan: unit,
          biaya: qty * unit,
          keterangan: editBiaya.keterangan || '',
          is_dpr: resolvedDpr
        });
        showAlert.success('Rincian biaya berhasil diperbarui');
        setIsEditModalOpen(false);
        fetchDetail();
      } catch (error) {
        showAlert.error(formatErrorMessage(error, 'Gagal memperbarui rincian biaya.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    setNewBiayaList((prev) =>
      prev.map((item) =>
        item.id === editBiaya.id
          ? {
              ...item,
              jenis: editBiaya.jenis,
              quantity: qty,
              unitAmount: unit,
              total: qty * unit,
              keterangan: editBiaya.keterangan || '',
              is_dpr: resolvedDpr
            }
          : item
      )
    );
    setIsEditModalOpen(false);
  };

  return {
    handleAddNewBiaya,
    handleSaveAll,
    handleOpenEditBackend,
    handleOpenEditNew,
    handleSaveEditBiaya
  };
};

export default useRincianBiayaActions;
