import { useState } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
  exportPegawai,
  importPegawai,
  syncPegawai
} from '../../../../services/pegawaiService';

const TEMPLATE_HEADERS = [
  { header: 'Kode Satuan Kerja', key: 'Kode Satuan Kerja', width: 20, style: { numFmt: '@' } },
  { header: 'Kode Tim Kerja', key: 'Kode Tim Kerja', width: 20, style: { numFmt: '@' } },
  { header: 'Nama', key: 'Nama', width: 25 },
  { header: 'Nama Gelar', key: 'Nama Gelar', width: 25 },
  { header: 'Jenis Kelamin', key: 'Jenis Kelamin', width: 15 },
  { header: 'Nomor HP', key: 'Nomor HP', width: 15, style: { numFmt: '@' } },
  { header: 'NIP Baru', key: 'NIP Baru', width: 20, style: { numFmt: '@' } },
  { header: 'NIP Lama', key: 'NIP Lama', width: 20, style: { numFmt: '@' } },
  { header: 'Email BPS', key: 'Email BPS', width: 25 },
  { header: 'Email Personal', key: 'Email Personal', width: 25 },
  { header: 'Jabatan', key: 'Jabatan', width: 20 },
  { header: 'Golongan', key: 'Golongan', width: 15 },
  { header: 'Pangkat', key: 'Pangkat', width: 15 }
];

const EXPORT_COLUMN_ORDER = [
  'nama_satuan_kerja', 'nama_tim_kerja', 'nama', 'nama_gelar', 'jenis_kelamin',
  'nomor_hp', 'nip_baru', 'nip_lama', 'email_bps', 'email_personal',
  'jabatan', 'golongan', 'pangkat', 'status'
];

const DEFAULT_EXPORT_COLUMNS = EXPORT_COLUMN_ORDER.reduce((acc, key) => ({ ...acc, [key]: true }), {});

/**
 * Custom Sub-Hook untuk menangani sinkronisasi API Wawai, unduh template,
 * impor Excel, dan ekspor Excel pada modul Master Pegawai.
 */
export const usePegawaiExcel = (fetchData) => {
  const [syncLoading, setSyncLoading] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState(DEFAULT_EXPORT_COLUMNS);

  const handleSyncPegawai = async () => {
    const confirmResult = await showAlert.confirm(
      'Sinkronisasi Pegawai',
      'Apakah Anda yakin ingin melakukan sinkronisasi data pegawai dari API wawai? Proses ini mungkin memakan waktu beberapa menit.',
      'Ya, Sinkronkan'
    );
    if (!confirmResult.isConfirmed) return;

    setSyncLoading(true);
    showAlert.progress(0, 'Sinkronisasi Data Pegawai', 'Menyiapkan sinkronisasi...');
    try {
      const res = await syncPegawai(({ percent, text, detail }) => {
        showAlert.progress(percent, text, detail);
      });
      showAlert.close();
      if (res?.status === 'success') {
        const { created = 0, updated = 0, skipped = 0, total_source = 0, errors } = res || {};
        let msg = `Sinkronisasi selesai.\nTotal sumber: ${total_source}\nDitambahkan: ${created}\nDiperbarui: ${updated}\nDilewati: ${skipped}`;
        if (errors && errors.length) msg += `\nError (${errors.length}): ${errors.slice(0, 5).join('; ')}`;
        showAlert.success({ title: 'Sinkronisasi Berhasil', description: msg });
      } else {
        showAlert.error({ title: 'Sinkronisasi Gagal', description: res?.message || 'Terjadi kesalahan saat sinkronisasi.' });
      }
      fetchData();
    } catch (error) {
      showAlert.close();
      console.error('Gagal sinkronisasi pegawai:', error);
      showAlert.error({
        title: 'Sinkronisasi Gagal',
        description: error.response?.data?.message || error.message || 'Terjadi kesalahan saat sinkronisasi.'
      });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');
    worksheet.columns = TEMPLATE_HEADERS;
    worksheet.addRow({
      'Kode Satuan Kerja': '', 'Kode Tim Kerja': '', Nama: '', 'Nama Gelar': '',
      'Jenis Kelamin': 'L', 'Nomor HP': '', 'NIP Baru': '', 'NIP Lama': '',
      'Email BPS': '', 'Email Personal': '', Jabatan: '', Golongan: '', Pangkat: ''
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_pegawai.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    showAlert.success('Template berhasil diunduh');
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    if (!['.xlsx', '.xls'].includes(ext)) {
      showAlert.error({ title: 'Format File Salah', description: 'Harap upload file Excel (.xlsx atau .xls)' });
      e.target.value = null;
      return;
    }

    try {
      showAlert.loading('Sedang memproses file...');
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await file.arrayBuffer());
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet) throw new Error('File Excel tidak memiliki worksheet');

      const headers = [];
      worksheet.getRow(1).eachCell((cell) => headers.push(cell.value));
      const expectedHeaders = TEMPLATE_HEADERS.map((h) => h.header);
      const missingHeaders = expectedHeaders.filter((h) => !headers.includes(h));
      if (missingHeaders.length > 0) {
        throw new Error(`Format header tidak sesuai. Header yang hilang: ${missingHeaders.join(', ')}`);
      }
      if (worksheet.rowCount <= 1) throw new Error('File Excel kosong (tidak ada data)');

      const response = await importPegawai(file);
      showAlert.success({ title: 'Upload Berhasil', description: response.data?.message || 'Data berhasil diupload' });
      fetchData();
    } catch (error) {
      console.error('Gagal mengunggah template pegawai:', error);
      showAlert.error({ title: 'Gagal Upload', description: error.response?.data?.message || error.message });
    }
    e.target.value = null;
  };

  const handleProcessExport = async () => {
    try {
      const selectedColumns = EXPORT_COLUMN_ORDER.filter((key) => exportColumns[key]);
      const response = await exportPegawai({ columns: selectedColumns });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'data_pegawai.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setIsExportModalOpen(false);
      showAlert.success('Data berhasil diexport');
    } catch (error) {
      console.error('Gagal ekspor data pegawai:', error);
      showAlert.error({ title: 'Gagal Export', description: 'Gagal melakukan export data' });
    }
  };

  return {
    syncLoading,
    isExportModalOpen,
    setIsExportModalOpen,
    exportColumns,
    setExportColumns,
    handleSyncPegawai,
    handleDownloadTemplate,
    handleUploadTemplate,
    handleProcessExport
  };
};

export default usePegawaiExcel;
