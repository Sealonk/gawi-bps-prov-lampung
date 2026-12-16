import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { showAlert } from '../../../../lib/sweetalert';
import { 
  getLaporanList, 
  exportLaporan, 
  generateLaporanWord,
  generateLaporanPdf,
  uploadLaporanFile,
  downloadLaporanFile
} from '../../../../services/perjalananDinasService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import useDataTable from '../../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';

/**
 * Custom Hook: useLaporan
 * 
 * Mengisolasi state filter, tab status, pagination, serta aksi berkas dan modal pelaksana.
 */
export const useLaporan = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, hasPermission } = useAuth();
  
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState(() => searchParams.get('tab') || searchParams.get('status') || '');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const { yearOptions } = useFilterTahunOptions();
  const { data: satuanKerjaOptions } = useSatkerLookup();
  const [uploadingLaporanFor, setUploadingLaporanFor] = useState(null);
  
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedLaporan, setSelectedLaporan] = useState(null);
  const [pelaksanaList, setPelaksanaList] = useState([]);

  // Setup DataTable Hook
  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    summary
  } = useDataTable({
    fetchService: getLaporanList,
    filterParams: useMemo(() => ({
      tahun: filterTahun || undefined,
      satker_id: filterSatkerId || undefined,
      status: filterStatus || undefined,
    }), [filterTahun, filterSatkerId, filterStatus])
  });

  const handleOpenPelaksana = (item) => {
    const rowPelaksanas = item.pelaksanas || item.surat_tugas?.pelaksanas || item.suratTugas?.pelaksanas || [];
    setSelectedLaporan(item);
    setPelaksanaList(rowPelaksanas);
    setIsPelaksanaModalOpen(true);
  };

  const handleExportData = async () => {
    try {
      showAlert.loading('Sedang menyiapkan data export...');
      const response = await exportLaporan({ tahun: filterTahun, satker_id: filterSatkerId });
      showAlert.close();
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laporan_perjadin_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showAlert.success('Data berhasil diexport');
    } catch (error) {
      console.error('Export failed:', error);
      showAlert.error('Gagal melakukan export data');
    }
  };

  const handlePreviewGeneratedPdf = async (item) => {
    try {
      showAlert.loading('Sedang mengunduh berkas PDF...');
      const response = await generateLaporanPdf(item.slug || item.id);
      showAlert.close();
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Preview PDF failed:', error);
      showAlert.error('Gagal membuka preview PDF');
    }
  };

  const handleGenerateLaporan = async (item) => {
    try {
      showAlert.loading('Sedang memproses dokumen Word...');
      const response = await generateLaporanWord(item.slug || item.id);
      showAlert.close();
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Laporan_${item.slug || item.id}.docx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Generate Word failed:', error);
      showAlert.error('Gagal mengunduh dokumen Word');
    }
  };

  const handleUploadLaporan = async (item, file) => {
    if (!file) return;
    try {
      setUploadingLaporanFor(item.id);
      showAlert.loading('Mengunggah berkas PDF signed...');
      await uploadLaporanFile(item.slug || item.id, file);
      showAlert.success('Berkas laporan berhasil diunggah');
      fetchData();
    } catch (error) {
      console.error('Upload failed:', error);
      showAlert.error('Gagal mengunggah berkas laporan');
    } finally {
      setUploadingLaporanFor(null);
    }
  };

  const handlePreviewUploadedPdf = async (item) => {
    try {
      showAlert.loading('Membuka berkas...');
      const response = await downloadLaporanFile(item.slug || item.id);
      showAlert.close();
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Download file failed:', error);
      showAlert.error('Gagal membuka berkas laporan');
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
    filterTahun,
    setFilterTahun,
    yearOptions,
    satuanKerjaOptions,
    uploadingLaporanFor,
    isPelaksanaModalOpen,
    setIsPelaksanaModalOpen,
    selectedLaporan,
    setSelectedLaporan,
    pelaksanaList,
    setPelaksanaList,
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    summary,
    handleOpenPelaksana,
    handleExportData,
    handlePreviewGeneratedPdf,
    handleGenerateLaporan,
    handleUploadLaporan,
    handlePreviewUploadedPdf,
  };
};
