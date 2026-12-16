import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { showAlert } from '../../../../lib/sweetalert';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';
import useDataTable from '../../../../hooks/useDataTable';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import {
  getRincianBiayaList,
  exportRincianBiaya,
  downloadKwitansiWord,
  uploadKwitansiPdf,
  generateRincianBiayaKwitansiPdf,
  updatePelaksanaSpd
} from '../../../../services/perjalananDinasService';

export const useRincianBiaya = () => {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();

  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const { data: satuanKerjaOptions } = useSatkerLookup({ enabled: Boolean(user) });
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [uploadingKwitansiFor, setUploadingKwitansiFor] = useState(null);
  const [isSpdModalOpen, setIsSpdModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [selectedItemForPdf, setSelectedItemForPdf] = useState(null);
  const [spdFormData, setSpdFormData] = useState({
    pelaksana_id: '',
    spd_no: '',
    spd_tanggal: new Date().toISOString().split('T')[0]
  });
  const [exportColumns, setExportColumns] = useState({
    nomor_rincian: true,
    nomor_surat_tugas: true,
    total_biaya: true,
    keterangan: true,
    status: true
  });

  useEffect(() => {
    if (!user || checkRole(user, ANY_ADMIN_ROLES)) return;
    const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
    if (userSatkerId) setFilterSatkerId(userSatkerId);
  }, [user]);

  const filterParams = useMemo(() => ({
    satuan_kerja_kode: filterSatkerId,
    status: filterStatus
  }), [filterSatkerId, filterStatus]);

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
    fetchService: getRincianBiayaList,
    initialSort: { key: 'created_at', order: 'desc' },
    filterParams
  });

  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter((key) => exportColumns[key]);
      const response = await exportRincianBiaya(selectedColumns);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'data_rincian_biaya.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      setIsExportModalOpen(false);
    } catch (error) {
      console.error('Export failed:', error);
      showAlert.error('Gagal mengekspor data');
    }
  };

  const handleDownloadKwitansiWord = async (item) => {
    const targetId = item.slug || item.id || item.laporan_id;
    try {
      const response = await downloadKwitansiWord(targetId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Kwitansi_${item.nomor_surat_tugas || item.nomor_surat || targetId}.docx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Download Kwitansi Word failed:', error);
      showAlert.error('Gagal mengunduh Kwitansi Word');
    }
  };

  const buildSpdFormData = (pelaksana) => ({
    pelaksana_id: pelaksana ? String(pelaksana.id) : '',
    spd_no: pelaksana?.spd?.no || pelaksana?.spd?.no_spd || '',
    spd_tanggal: pelaksana?.spd?.tgl || pelaksana?.spd?.tgl_spd || new Date().toISOString().split('T')[0],
  });

  const handleOpenSpdModal = useCallback((item) => {
    const pelaksanaDetails = Array.isArray(item?.pelaksana_details) ? item.pelaksana_details : [];
    const defaultPelaksana =
      pelaksanaDetails.find((p) => p.has_rincian && Number(p.status_kehadiran) === 1) ||
      pelaksanaDetails.find((p) => p.has_rincian) ||
      pelaksanaDetails[0] ||
      null;

    setSelectedItemForPdf(item);
    setSpdFormData(buildSpdFormData(defaultPelaksana));
    setIsSpdModalOpen(true);
  }, []);

  const pelaksanaOptionsForModal = useMemo(() => {
    if (!Array.isArray(selectedItemForPdf?.pelaksana_details)) return [];
    return selectedItemForPdf.pelaksana_details.map((pelaksana) => ({
      ...pelaksana,
      value: String(pelaksana.id),
      label: pelaksana.nama || `Pelaksana #${pelaksana.id}`,
    }));
  }, [selectedItemForPdf]);

  const selectedPelaksanaForModal = useMemo(
    () => pelaksanaOptionsForModal.find((p) => p.value === String(spdFormData.pelaksana_id)) || null,
    [pelaksanaOptionsForModal, spdFormData.pelaksana_id]
  );

  const handlePelaksanaChange = useCallback(
    (pelaksanaId) => {
      const pelaksana = pelaksanaOptionsForModal.find((p) => p.value === String(pelaksanaId)) || null;
      setSpdFormData(buildSpdFormData(pelaksana));
    },
    [pelaksanaOptionsForModal]
  );

  const handleGeneratePdf = async () => {
    if (!selectedItemForPdf) return;
    const targetId = selectedItemForPdf.slug || selectedItemForPdf.id || selectedItemForPdf.laporan_id;
    if (!targetId) return;

    if (!spdFormData.pelaksana_id || !String(spdFormData.spd_no || '').trim() || !spdFormData.spd_tanggal) {
      showAlert.error('Pelaksana, Nomor SPD, dan Tanggal SPD wajib diisi.');
      return;
    }

    if (!selectedPelaksanaForModal) {
      showAlert.error('Pelaksana yang dipilih tidak ditemukan.');
      return;
    }

    if (!selectedPelaksanaForModal.has_rincian) {
      showAlert.error('Pelaksana yang dipilih belum memiliki rincian biaya.');
      return;
    }

    if (Number(selectedPelaksanaForModal.status_kehadiran) !== 1) {
      showAlert.error('SPD tidak dapat digenerate karena pelaksana tidak berangkat perjalanan dinas.');
      return;
    }

    setIsGeneratingPdf(true);
    try {
      await updatePelaksanaSpd(selectedPelaksanaForModal.id, {
        no: String(spdFormData.spd_no).trim(),
        tgl: spdFormData.spd_tanggal,
      });

      const response = await generateRincianBiayaKwitansiPdf(targetId, {
        pelaksana_id: selectedPelaksanaForModal.id,
        spd_no: String(spdFormData.spd_no).trim(),
        spd_tanggal: spdFormData.spd_tanggal,
      });

      const blob = new Blob([response.data], { type: response.headers?.['content-type'] || 'application/pdf' });
      const header =
        response?.headers?.['content-disposition'] ||
        response?.headers?.['Content-Disposition'] ||
        '';
      let downloadFilename = '';
      if (typeof header === 'string' && header) {
        const utf8Match = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
        if (utf8Match?.[1]) {
          try {
            downloadFilename = decodeURIComponent(utf8Match[1].trim());
          } catch {
            downloadFilename = utf8Match[1].trim();
          }
        } else {
          const plainMatch = header.match(/filename\s*=\s*"?([^";]+)"?/i);
          if (plainMatch?.[1]) {
            downloadFilename = plainMatch[1].trim();
          }
        }
      }

      if (!downloadFilename) {
        const rawNoSurat =
          selectedItemForPdf.nomor_surat_tugas ||
          selectedItemForPdf.nomor_surat ||
          selectedItemForPdf.surat_tugas?.no_surat ||
          `laporan_${targetId}`;
        const safeNoSurat = String(rawNoSurat).trim().replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
        const safeNama = String(selectedPelaksanaForModal.nama || `pelaksana-${selectedPelaksanaForModal.id}`)
          .trim()
          .replace(/[^A-Za-z0-9._-]+/g, '_')
          .replace(/^_+|_+$/g, '');
        downloadFilename = `Rincian Biaya-${safeNoSurat}-${safeNama}.pdf`;
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', downloadFilename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setIsSpdModalOpen(false);
      fetchData();
      showAlert.success('Data SPD disimpan & PDF rincian biaya berhasil diunduh.');
    } catch (error) {
      console.error('Generate PDF failed:', error);
      let msg = 'Gagal men-generate PDF Rincian Biaya.';
      if (error?.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) msg = parsed.message;
        } catch {
          // Gunakan pesan default jika respons bukan JSON
        }
      } else if (error?.response?.data?.message) {
        msg = error.response.data.message;
      }
      showAlert.error(msg);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return {
    navigate,
    user,
    hasPermission,
    filterSatkerId,
    setFilterSatkerId,
    filterStatus,
    setFilterStatus,
    satuanKerjaOptions,
    isExportModalOpen,
    setIsExportModalOpen,
    uploadingKwitansiFor,
    setUploadingKwitansiFor,
    isSpdModalOpen,
    setIsSpdModalOpen,
    isGeneratingPdf,
    selectedItemForPdf,
    pelaksanaOptionsForModal,
    selectedPelaksanaForModal,
    spdFormData,
    setSpdFormData,
    exportColumns,
    setExportColumns,
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse,
    handleProcessExport,
    handleDownloadKwitansiWord,
    handleOpenSpdModal,
    handlePelaksanaChange,
    handleGeneratePdf
  };
};
