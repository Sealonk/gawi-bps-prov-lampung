import { showAlert } from "../../../../lib/sweetalert";
import { exportPOK, importPOK } from "../../../../services/pokService";
import { checkRole } from "../../../../utils/roleHelper";
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';

const POK_TEMPLATE_COLUMNS = [
  { header: "Tahun Anggaran", key: "tahun_anggaran", width: 15 },
  { header: "Satuan Kerja", key: "satuan_kerja", width: 20, style: { numFmt: "@" } },
  { header: "Kode Program", key: "kode_program", width: 15, style: { numFmt: "@" } },
  { header: "Nama Program", key: "nama_program", width: 30, style: { numFmt: "@" } },
  { header: "Kode Kegiatan", key: "kode_kegiatan", width: 15, style: { numFmt: "@" } },
  { header: "Nama Kegiatan", key: "nama_kegiatan", width: 30, style: { numFmt: "@" } },
  { header: "Kode Output", key: "kode_output", width: 15, style: { numFmt: "@" } },
  { header: "Nama Output", key: "nama_output", width: 30, style: { numFmt: "@" } },
  { header: "Kode Sub Output", key: "kode_sub_output", width: 15, style: { numFmt: "@" } },
  { header: "Nama Sub Output", key: "nama_sub_output", width: 30, style: { numFmt: "@" } },
  { header: "Kode Komponen", key: "kode_komponen", width: 15, style: { numFmt: "@" } },
  { header: "Nama Komponen", key: "nama_komponen", width: 30, style: { numFmt: "@" } },
  { header: "Kode Sub Komponen", key: "kode_sub_komponen", width: 15, style: { numFmt: "@" } },
  { header: "Nama Sub Komponen", key: "nama_sub_komponen", width: 30, style: { numFmt: "@" } },
  { header: "Kode Akun", key: "kode_akun", width: 15, style: { numFmt: "@" } },
  { header: "Nama Akun", key: "nama_akun", width: 30, style: { numFmt: "@" } },
  { header: "Detil", key: "detil", width: 40, style: { numFmt: "@" } },
];

/**
 * Custom Sub-Hook untuk menangani ekspor Excel, unduh template, dan impor file POK.
 */
export const usePokExcel = ({ user, search, satuanKerjaList, fetchData }) => {
  const handleExportData = async () => {
    try {
      const response = await exportPOK({
        search,
        satuan_kerja_kode: checkRole(user, ANY_ADMIN_ROLES) ? "" : user.satuan_kerja_kode,
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `pok_export_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showAlert.success("Data POK berhasil diexport");
    } catch (error) {
      console.error("Gagal ekspor data POK:", error);
      showAlert.error("Gagal mengexport data");
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Template POK");
      worksheet.columns = POK_TEMPLATE_COLUMNS;

      const satkerSheet = workbook.addWorksheet("Referensi Satuan Kerja");
      satkerSheet.columns = [
        { header: "Kode Satuan Kerja", key: "kode", width: 20 },
        { header: "Nama Satuan Kerja", key: "nama", width: 40 },
      ];

      if (Array.isArray(satuanKerjaList)) {
        satuanKerjaList.forEach((satker) => {
          satkerSheet.addRow({
            kode: satker.kode_satuan_kerja,
            nama: satker.nama_satuan_kerja,
          });
        });
      }

      worksheet.getRow(1).font = { bold: true };
      satkerSheet.getRow(1).font = { bold: true };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "template_import_pok.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
      showAlert.success("Template berhasil diunduh");
    } catch (error) {
      console.error("Gagal membuat template POK:", error);
      showAlert.error("Gagal mengunduh template");
    }
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      showAlert.loading("Sedang memproses file...");
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await file.arrayBuffer());
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet || worksheet.rowCount <= 1) {
        throw new Error("File Excel kosong atau format tidak valid");
      }

      const res = await importPOK(file);
      showAlert.success(res.data?.message || "File berhasil diimpor");
      fetchData();
    } catch (error) {
      console.error("Gagal mengunggah file POK:", error);
      showAlert.error("Gagal mengunggah file: " + (error.response?.data?.message || error.message));
    } finally {
      e.target.value = null;
    }
  };

  return {
    handleExportData,
    handleDownloadTemplate,
    handleUploadTemplate,
  };
};

export default usePokExcel;
