import { showAlert } from '../../../../lib/sweetalert';
import {
  importBankAccount,
  exportBankAccount
} from '../../../../services/bankAccountService';

/**
 * Custom Sub-Hook untuk menangani unduh template, impor Excel, dan ekspor data
 * pada modul Master Akun Bank.
 */
export const useAkunBankExcel = (fetchData) => {
  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    worksheet.columns = [
      { header: 'Kode Satuan Kerja', key: 'kode_satker', width: 20, style: { numFmt: '@' } },
      { header: 'Tipe (Pegawai/Mitra/Stakeholder)', key: 'tipe_pemilik', width: 28, style: { numFmt: '@' } },
      { header: 'NIP/NIK', key: 'nik_nip', width: 22, style: { numFmt: '@' } },
      { header: 'No Rekening', key: 'no_rekening', width: 22, style: { numFmt: '@' } },
      { header: 'Nama Rekening', key: 'nama_rekening', width: 26, style: { numFmt: '@' } },
      { header: 'Nama Bank', key: 'nama_bank', width: 22, style: { numFmt: '@' } }
    ];

    worksheet.addRow({
      kode_satker: '',
      tipe_pemilik: 'Pegawai',
      nik_nip: '',
      no_rekening: '',
      nama_rekening: '',
      nama_bank: ''
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_akun_bank.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    showAlert.success('Template berhasil diunduh');
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await importBankAccount(file);
      showAlert.success('Import berhasil');
      fetchData();
    } catch (error) {
      console.error('Gagal impor data akun bank:', error);
      showAlert.error('Gagal import data');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportData = async () => {
    try {
      const response = await exportBankAccount({
        columns: ['nama_satuan_kerja', 'tipe_pemilik', 'nik_nip', 'no_rekening', 'nama_rekening', 'nama_bank']
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `data_akun_bank_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showAlert.success('Export berhasil');
    } catch (error) {
      console.error('Gagal ekspor data akun bank:', error);
      showAlert.error('Gagal export data');
    }
  };

  return {
    handleDownloadTemplate,
    handleUploadTemplate,
    handleExportData
  };
};

export default useAkunBankExcel;
