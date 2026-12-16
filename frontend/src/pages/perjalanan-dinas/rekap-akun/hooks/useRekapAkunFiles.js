import { useState } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import api from '../../../../lib/axios';
import {
  downloadRekapitulasiByAkunZip,
  exportRekapitulasiByAkun
} from '../../../../services/perjalananDinasService';

/**
 * Resolusi URL publik berkas storage aplikasi dari path relatif maupun absolut.
 */
const resolvePublicUrl = (value) => {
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

  const baseApi = String(import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/+$/, '');
  const base = baseApi.replace(/\/api$/i, '');
  const fixed = raw.replace(/^\/api\/storage\//i, '/storage/').replace(/^api\/storage\//i, 'storage/');
  return fixed.startsWith('/') ? `${base}${fixed}` : `${base}/${fixed}`;
};

/**
 * Custom Sub-Hook untuk menangani unduh arsip ZIP, ekspor Excel,
 * serta pratinjau berkas dokumen dan bukti biaya Rekapitulasi Akun.
 */
export const useRekapAkunFiles = (filters) => {
  const [downloadingKodeAkun, setDownloadingKodeAkun] = useState('');
  const [exportLoading, setExportLoading] = useState(false);
  const [openingFile, setOpeningFile] = useState('');

  const getFileKey = (bukti) => {
    if (bukti && typeof bukti === 'object' && bukti.rincian_biaya_id) {
      return `${bukti.rincian_biaya_id}:${bukti.index}`;
    }
    return String(bukti || '');
  };

  const triggerBlobDownload = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadZip = async (item) => {
    const kodeAkun = item.kode_akun || item.kode;
    if (!kodeAkun) {
      showAlert.error('Kode akun tidak tersedia');
      return;
    }

    try {
      setDownloadingKodeAkun(kodeAkun);
      const response = await downloadRekapitulasiByAkunZip({
        kode_akun: kodeAkun,
        tahun: filters.tahun || undefined,
        satuan_kerja_kode: filters.satuan_kerja_kode || undefined
      });
      triggerBlobDownload(response.data || response, `Rekap_ByAkun_${kodeAkun}_${filters.tahun}.zip`);
    } catch (error) {
      console.error('Gagal mengunduh berkas ZIP:', error);
      showAlert.error('Gagal mengunduh berkas');
    } finally {
      setDownloadingKodeAkun('');
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const response = await exportRekapitulasiByAkun(filters);
      triggerBlobDownload(new Blob([response.data]), `Rekap_Akun_${filters.tahun}.xlsx`);
      showAlert.success('Data berhasil diexport');
    } catch (error) {
      console.error('Gagal ekspor data rekap akun:', error);
      showAlert.error('Gagal melakukan export data');
    } finally {
      setExportLoading(false);
    }
  };

  const openFile = async (path) => {
    if (!path) return;
    const url = resolvePublicUrl(path);
    if (!url) return;

    const tab = window.open('', '_blank', 'noopener,noreferrer');
    setOpeningFile(String(path));
    try {
      const response = await api.get(url, { responseType: 'blob' });
      const blob = response?.data;
      if (!blob) {
        tab?.close();
        showAlert.error('File tidak ditemukan');
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = objectUrl;
      } else {
        window.open(objectUrl, '_blank', 'noopener,noreferrer');
      }
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (error) {
      tab?.close();
      console.error('Gagal membuka file:', error);
      showAlert.error('Gagal membuka file');
    } finally {
      setOpeningFile('');
    }
  };

  const openBuktiFile = async (bukti) => {
    if (!bukti || !bukti.rincian_biaya_id) return;
    const url = resolvePublicUrl(`/api/perjalanan-dinas/rincian-biaya/${bukti.rincian_biaya_id}/bukti/${bukti.index}/view`);
    if (!url) return;

    setOpeningFile(getFileKey(bukti));
    try {
      const response = await api.get(url, { responseType: 'blob' });
      const blob = response?.data;
      if (!blob) {
        showAlert.error('File tidak ditemukan');
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (error) {
      console.error('Gagal membuka file bukti:', error);
      showAlert.error('Gagal membuka file bukti');
    } finally {
      setOpeningFile('');
    }
  };

  return {
    downloadingKodeAkun,
    exportLoading,
    openingFile,
    handleDownloadZip,
    handleExport,
    openFile,
    openBuktiFile,
    getFileKey
  };
};

export default useRekapAkunFiles;
