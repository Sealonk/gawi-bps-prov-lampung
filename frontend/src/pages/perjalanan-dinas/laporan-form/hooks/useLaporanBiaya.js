import { useState } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
  generateSuratPernyataanTidakMenginapHotel,
  generateSuratPernyataanTidakMenggunakanKendaraanDinas,
} from '../../../../services/perjalananDinasService';

export const downloadBlobResponse = (response, filename) => {
  const blob = response?.data;
  if (!blob) return;
  const header = response?.headers?.['content-disposition'] || response?.headers?.['Content-Disposition'] || '';
  let headerFilename = '';
  if (typeof header === 'string' && header) {
    const utf8Match = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
    if (utf8Match && utf8Match[1]) {
      try {
        headerFilename = decodeURIComponent(utf8Match[1].trim());
      } catch {
        headerFilename = utf8Match[1].trim();
      }
    } else {
      const plainMatch = header.match(/filename\s*=\s*"?([^";]+)"?/i);
      if (plainMatch && plainMatch[1]) headerFilename = plainMatch[1].trim();
    }
  }
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = headerFilename || filename || 'document.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Custom Hook useLaporanBiaya
 * Menangani state rincian biaya kwitansi riil, modal biaya, dan generator surat pernyataan
 */
export const useLaporanBiaya = ({ selectedST, pelaksanaOptions, pelaksanaChecklist }) => {
  const [selectedPelaksanaId, setSelectedPelaksanaId] = useState('');
  const [selectedBiayaType, setSelectedBiayaType] = useState('');
  const [biayaItems, setBiayaItems] = useState([]);
  const [isBiayaModalOpen, setIsBiayaModalOpen] = useState(false);
  const [editingBiayaIndex, setEditingBiayaIndex] = useState(null);
  const [generatingSuratPernyataan, setGeneratingSuratPernyataan] = useState(false);

  const [biayaForm, setBiayaForm] = useState({
    jenis: '',
    jumlah: '',
    satuan: '',
    total: '',
    keterangan: '',
    files: [],
    existingFiles: []
  });

  const resetBiayaForm = () => {
    setBiayaForm({
      jenis: selectedBiayaType || '',
      jumlah: '',
      satuan: '',
      total: '',
      keterangan: '',
      files: [],
      existingFiles: []
    });
  };

  const handleOpenBiayaModal = (index = null) => {
    const activePelaksana = pelaksanaOptions.filter((opt) => {
      const check = pelaksanaChecklist.find((c) => c.id === opt.id);
      return check ? Number(check.status_kehadiran) === 1 : true;
    });

    if (activePelaksana.length === 0) {
      showAlert.error('Tidak ada pelaksana yang berstatus berangkat untuk diinput rincian biayanya.');
      return;
    }

    if (index !== null && biayaItems[index]) {
      const item = biayaItems[index];
      setEditingBiayaIndex(index);
      setSelectedPelaksanaId(item.pelaksanaId);
      setSelectedBiayaType(item.jenis);
      setBiayaForm({
        jenis: item.jenis,
        jumlah: item.jumlah,
        satuan: item.satuan,
        total: String(item.total),
        keterangan: item.keterangan || '',
        files: item.files || [],
        existingFiles: item.existingFiles || []
      });
    } else {
      resetBiayaForm();
      setEditingBiayaIndex(null);
    }
    setIsBiayaModalOpen(true);
  };

  const handleGenerateSuratPernyataanTidakMenginapHotel = async () => {
    if (!selectedST || !selectedPelaksanaId) {
      showAlert.error('Pilih surat tugas dan pelaksana terlebih dahulu');
      return;
    }
    if (!biayaForm.keterangan || !biayaForm.keterangan.trim()) {
      showAlert.error('Isi alasan Penginapan 30% terlebih dahulu');
      return;
    }

    try {
      setGeneratingSuratPernyataan(true);
      const response = await generateSuratPernyataanTidakMenginapHotel({
        surat_tugas_id: selectedST.id || selectedST.slug,
        pelaksana_id: Number(selectedPelaksanaId),
        alasan: biayaForm.keterangan
      });
      downloadBlobResponse(response, 'Surat_pernyataan_tidak_menginap_di_hotel.pdf');
    } catch (error) {
      console.error('Failed to generate surat hotel:', error);
      showAlert.error(error?.response?.data?.message || 'Gagal generate surat pernyataan');
    } finally {
      setGeneratingSuratPernyataan(false);
    }
  };

  const handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas = async () => {
    if (!selectedST || !selectedPelaksanaId) {
      showAlert.error('Pilih surat tugas dan pelaksana terlebih dahulu');
      return;
    }
    try {
      setGeneratingSuratPernyataan(true);
      const response = await generateSuratPernyataanTidakMenggunakanKendaraanDinas({
        surat_tugas_id: selectedST.id || selectedST.slug,
        pelaksana_id: Number(selectedPelaksanaId)
      });
      downloadBlobResponse(response, 'Surat_pernyataan_tidak_menggunakan_kendaraan_dinas.pdf');
    } catch (error) {
      console.error('Failed to generate surat kendaraan:', error);
      showAlert.error(error?.response?.data?.message || 'Gagal generate surat pernyataan');
    } finally {
      setGeneratingSuratPernyataan(false);
    }
  };

  const handleSubmitBiaya = () => {
    if (!selectedPelaksanaId) {
      showAlert.error('Pilih pelaksana terlebih dahulu');
      return;
    }
    const pelaksana = pelaksanaOptions.find((p) => p.id === selectedPelaksanaId);
    if (!pelaksana) {
      showAlert.error('Pelaksana tidak ditemukan');
      return;
    }
    if (!biayaForm.jenis) {
      showAlert.error('Pilih jenis biaya');
      return;
    }
    if (!biayaForm.jumlah) {
      showAlert.error('Isi jumlah (kali/hari/malam)');
      return;
    }
    if (!biayaForm.satuan || !biayaForm.satuan.trim()) {
      showAlert.error('Isi satuan');
      return;
    }
    if (!biayaForm.total) {
      showAlert.error('Isi total biaya');
      return;
    }
    if (biayaForm.jenis === 'Penginapan 30%' && (!biayaForm.keterangan || !biayaForm.keterangan.trim())) {
      showAlert.error('Isi keterangan/alasan untuk Penginapan 30%');
      return;
    }

    const newItem = {
      id: editingBiayaIndex !== null ? biayaItems[editingBiayaIndex].id : `${selectedPelaksanaId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      pelaksanaId: selectedPelaksanaId,
      pelaksanaLabel: pelaksana.label,
      jenis: biayaForm.jenis,
      jumlah: biayaForm.jumlah,
      satuan: biayaForm.satuan,
      total: Number(biayaForm.total || 0),
      keterangan: biayaForm.keterangan || '',
      files: biayaForm.files || [],
      existingFiles: biayaForm.existingFiles || []
    };

    setBiayaItems((prev) => {
      if (editingBiayaIndex !== null) {
        const newItems = [...prev];
        newItems[editingBiayaIndex] = newItem;
        return newItems;
      }
      return [...prev, newItem];
    });
    resetBiayaForm();
    setEditingBiayaIndex(null);
    setIsBiayaModalOpen(false);
  };

  return {
    selectedPelaksanaId,
    setSelectedPelaksanaId,
    selectedBiayaType,
    setSelectedBiayaType,
    biayaItems,
    setBiayaItems,
    isBiayaModalOpen,
    setIsBiayaModalOpen,
    editingBiayaIndex,
    setEditingBiayaIndex,
    generatingSuratPernyataan,
    biayaForm,
    setBiayaForm,
    resetBiayaForm,
    handleOpenBiayaModal,
    handleGenerateSuratPernyataanTidakMenginapHotel,
    handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas,
    handleSubmitBiaya
  };
};
