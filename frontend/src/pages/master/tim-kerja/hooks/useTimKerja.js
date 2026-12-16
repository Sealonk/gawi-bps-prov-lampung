import { useState, useEffect, useMemo, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../../../../lib/sweetalert";
import useDataTable from "../../../../hooks/useDataTable";
import {
  getTimKerja,
  createTimKerja,
  updateTimKerja,
  deleteTimKerja,
  exportTimKerja,
  importTimKerja,
} from "../../../../services/timKerjaService";
import { getPegawaiList } from "../../../../services/pegawaiService";
import { useSatkerLookup } from "../../../../hooks/useMasterLookups";
import { useAuth } from "../../../../contexts/AuthContext";
import { checkRole } from "../../../../utils/roleHelper";
import { SUPERADMIN_ROLES } from '../../../../constants/roles';

const extractList = (res) =>
  Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : res?.data?.data || [];

/**
 * Custom Hook: useTimKerja
 *
 * Mengisolasi state filter, data table, dropdown Pegawai & Satker,
 * operasi CRUD, ekspor, dan impor data Excel Tim Kerja.
 */
export const useTimKerja = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();
  const [filterSatkerKode, setFilterSatkerKode] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [pegawaiList, setPegawaiList] = useState([]);
  const { data: satuanKerjaList } = useSatkerLookup();
  const [initialKetuaLabel, setInitialKetuaLabel] = useState("");
  const currentYear = new Date().getFullYear();

  const {
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse,
  } = useDataTable({
    fetchService: getTimKerja,
    filterParams: useMemo(() => {
      const params = {};
      if (filterSatkerKode) params.satuan_kerja_kode = filterSatkerKode;
      if (filterStatus !== "") params.status = filterStatus;
      return params;
    }, [filterSatkerKode, filterStatus]),
  });

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerKode(user.satuan_kerja_kode || "");
    }
  }, [user]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({
    kode: "", nama: "", akronim: "", tahun: currentYear,
    satuan_kerja_kode: null, ketua_nip_baru: null, status: true,
  });

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    tahun: true, satuan_kerja: true, kode: true, nama: true,
    akronim: true, ketua_tim: true, status: true,
  });

  const fetchPegawai = useCallback(async (searchTerm = "") => {
    try {
      const items = extractList(await getPegawaiList({ limit: 20, search: searchTerm }));
      const options = items.map((p) => ({ label: p.nama, value: p.nip_baru }));
      if (!searchTerm) setPegawaiList(options);
      return options;
    } catch (error) {
      console.error("Gagal mengambil data pegawai:", error);
      return [];
    }
  }, []);

  useEffect(() => {
    fetchPegawai();
  }, [fetchPegawai]);

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Template");
    worksheet.columns = [
      { header: "Tahun", key: "Tahun", width: 10 },
      { header: "Satuan Kerja", key: "Satuan Kerja", width: 20, style: { numFmt: "@" } },
      { header: "Kode", key: "Kode", width: 15, style: { numFmt: "@" } },
      { header: "Nama", key: "Nama", width: 30, style: { numFmt: "@" } },
      { header: "Akronim", key: "Akronim", width: 15, style: { numFmt: "@" } },
    ];
    worksheet.addRow({ Tahun: currentYear, "Satuan Kerja": "", Kode: "", Nama: "", Akronim: "" });

    const buffer = await workbook.xlsx.writeBuffer();
    const url = window.URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_tim_kerja.xlsx");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    showAlert.success("Template berhasil diunduh");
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
      if (!worksheet || worksheet.rowCount <= 1) throw new Error("File Excel kosong atau tidak valid");

      const response = await importTimKerja(file);
      showAlert.success(response.data?.message || "Data berhasil diupload");
      fetchData();
    } catch (error) {
      console.error("Gagal mengunggah file tim kerja:", error);
      showAlert.error("Gagal Upload: " + (error.response?.data?.message || error.message));
    } finally {
      e.target.value = null;
    }
  };

  const handleProcessExport = async () => {
    try {
      const columnOrder = ["tahun", "satuan_kerja", "kode", "nama", "akronim", "ketua_tim", "status"];
      const response = await exportTimKerja({ columns: columnOrder.filter((key) => exportColumns[key]) });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "data_tim_kerja.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setIsExportModalOpen(false);
      showAlert.success("Data berhasil diexport");
    } catch (error) {
      console.error("Gagal ekspor data tim kerja:", error);
      showAlert.error("Gagal melakukan export data");
    }
  };

  const openModalWithItem = (mode, item = null) => {
    setModalMode(mode);
    setFormData(
      item
        ? { ...item, ketua_nip_baru: item.ketua_nip_baru || null, status: Boolean(item.status) }
        : { kode: "", nama: "", akronim: "", tahun: currentYear, satuan_kerja_kode: null, ketua_nip_baru: null, status: true }
    );
    setInitialKetuaLabel(item?.nama_ketua || "");
    setIsModalOpen(true);
  };

  const handleAdd = () => openModalWithItem("add");
  const handleEdit = (item) => openModalWithItem("edit", item);
  const handleView = (item) => openModalWithItem("view", item);

  const handleDelete = async (item) => {
    const result = await showAlert.confirm("Apakah Anda yakin?", `Data tim kerja ${item.nama} akan dihapus.`);
    if (!result.isConfirmed) return;
    try {
      await deleteTimKerja(item.id);
      queryClient.invalidateQueries({ queryKey: ["lookup-tim-kerja"] });
      showAlert.success("Data berhasil dihapus");
      fetchData();
    } catch (error) {
      console.error("Gagal menghapus tim kerja:", error);
      showAlert.error("Gagal menghapus data");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === "add") {
        await createTimKerja(formData);
        showAlert.success("Data berhasil ditambahkan");
      } else if (modalMode === "edit") {
        await updateTimKerja(formData.id, formData);
        showAlert.success("Data berhasil diperbarui");
      }
      queryClient.invalidateQueries({ queryKey: ["lookup-tim-kerja"] });
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Gagal menyimpan tim kerja:", error);
      showAlert.error("Gagal menyimpan: " + (error.response?.data?.message || error.message));
    }
  };

  return {
    user, hasPermission, filterSatkerKode, setFilterSatkerKode, filterStatus, setFilterStatus, satuanKerjaList,
    pegawaiList, fetchPegawai, initialKetuaLabel, data, loading, search, sort,
    pagination, handleSort, handleSearch, handlePageChange, rawResponse, isModalOpen, setIsModalOpen,
    modalMode, formData, setFormData, isExportModalOpen, setIsExportModalOpen,
    exportColumns, setExportColumns, handleDownloadTemplate, handleUploadTemplate,
    handleProcessExport, handleAdd, handleEdit, handleView, handleDelete, handleSubmit,
  };
};
