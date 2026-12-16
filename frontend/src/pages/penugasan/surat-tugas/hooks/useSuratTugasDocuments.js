import { useState } from "react";
import { showAlert } from "../../../../lib/sweetalert";
import {
  exportSuratTugas,
  generateSuratTugasWord,
  generateSuratTugasPdf,
  downloadSuratTugasPdf,
  uploadSuratTugasFile,
  downloadSuratTugasTemplate,
  importSuratTugas,
} from "../../../../services/perjalananDinasService";

const triggerBlobDownload = (data, filename) => {
  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Custom Sub-Hook untuk menangani aksi dokumen Surat Tugas:
 * cetak Word/PDF, unggah E-TTD, unduh template, impor, dan ekspor Excel.
 */
export const useSuratTugasDocuments = (fetchData) => {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    no_surat: true,
    tanggal_surat: true,
    maksud: true,
    tujuan: true,
    tgl_berangkat: true,
    tgl_pulang: true,
  });

  const handleGenerateWord = async (item) => {
    try {
      const response = await generateSuratTugasWord(item.slug || item.id);
      const safeNoSurat = (item.no_surat || "").toString().replace(/[^\w-]/g, "_");
      const fileName = safeNoSurat ? `Surat_Tugas_${safeNoSurat}.docx` : `Surat_Tugas_${item.slug || item.id}.docx`;
      triggerBlobDownload(response.data, fileName);
    } catch (error) {
      console.error("Gagal generate dokumen Word:", error);
      showAlert.error("Gagal generate dokumen Word");
    }
  };

  const handleUploadEttd = (item) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,.pdf";
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showAlert.loading("Sedang mengupload file...");
        await uploadSuratTugasFile(item.slug || item.id, file);
        showAlert.success("File surat tugas berhasil diupload");
        fetchData();
      } catch (error) {
        console.error("Gagal mengupload file E-TTD:", error);
        showAlert.error("Gagal mengupload file surat tugas");
      }
    };
    input.click();
  };

  const handlePreviewPdf = async (item) => {
    try {
      showAlert.loading("Sedang memuat PDF...");
      const response = await downloadSuratTugasPdf(item.slug || item.id);
      showAlert.close();
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      window.open(url, "_blank");
    } catch (error) {
      console.error("Gagal memuat PDF:", error);
      showAlert.error("Gagal memuat PDF. Pastikan Anda memiliki akses.");
    }
  };

  const handleGeneratePdf = async (item) => {
    try {
      showAlert.loading("Sedang generate PDF...");
      const response = await generateSuratTugasPdf(item.slug);
      showAlert.close();
      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: response.data.type || "application/pdf" })
      );
      window.open(url, "_blank");
    } catch (error) {
      showAlert.close();
      console.error("Gagal generate PDF:", error);
      showAlert.error("Gagal generate PDF");
    }
  };

  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter((key) => exportColumns[key]);
      const response = await exportSuratTugas(selectedColumns);
      triggerBlobDownload(response.data, "data_surat_tugas.xlsx");
      setIsExportModalOpen(false);
      showAlert.success("Data berhasil diexport");
    } catch (error) {
      console.error("Gagal melakukan export data:", error);
      showAlert.error("Gagal melakukan export data");
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await downloadSuratTugasTemplate();
      triggerBlobDownload(response.data, "Template_Import_Surat_Tugas.xlsx");
    } catch (error) {
      console.error("Gagal mengunduh template:", error);
      showAlert.error("Gagal mengunduh template");
    }
  };

  const handleImport = async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".xlsx,.xls,.csv";
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showAlert.loading("Sedang mengimpor data...");
        const response = await importSuratTugas(file);
        showAlert.close();
        showAlert.success(response.message || "Import berhasil");
        fetchData();
      } catch (error) {
        showAlert.close();
        if (error.response?.data?.errors) {
          showAlert.error(error.response.data.errors.join("\n"));
        } else {
          showAlert.error(error.response?.data?.message || "Gagal mengimpor data");
        }
      }
    };
    input.click();
  };

  return {
    isExportModalOpen,
    setIsExportModalOpen,
    exportColumns,
    setExportColumns,
    handleGenerateWord,
    handleUploadEttd,
    handlePreviewPdf,
    handleGeneratePdf,
    handleProcessExport,
    handleDownloadTemplate,
    handleImport,
  };
};

export default useSuratTugasDocuments;
