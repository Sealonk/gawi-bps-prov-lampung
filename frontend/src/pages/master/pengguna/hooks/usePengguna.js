import { useState, useEffect, useCallback } from "react";
import ExcelJS from "exceljs";
import { showAlert } from "../../../../lib/sweetalert";
import useDataTable from "../../../../hooks/useDataTable";
import {
  getPenggunaList,
  createPengguna,
  updatePengguna,
  deletePengguna,
  exportPengguna,
  importPengguna,
} from "../../../../services/penggunaService";
import { getRoles } from "../../../../services/roleService";
import { useSatkerLookup } from "../../../../hooks/useMasterLookups";
import { useAuth } from "../../../../contexts/AuthContext";
import { checkRole } from "../../../../utils/roleHelper";
import { SUPERADMIN_ROLES } from '../../../../constants/roles';

/**
 * Custom Hook: usePengguna
 * 
 * Mengisolasi state, dropdown data, ekspor/impor Excel, dan komunikasi CRUD API Pengguna.
 */
export const usePengguna = () => {
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState("");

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
  } = useDataTable({
    fetchService: getPenggunaList,
    filterParams: { satuan_kerja_kode: filterSatkerId },
  });

  const [roleList, setRoleList] = useState([]);
  const { data: satuanKerjaList } = useSatkerLookup();

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerId(user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode || "");
    }
  }, [user]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({
    satuan_kerja_kode: "",
    username: "",
    email: "",
    password: "",
    roles: [],
    status: 1,
  });

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    kode_satuan_kerja: true,
    satuan_kerja_nama: true,
    email: true,
    username: true,
    nama_pegawai: true,
    roles: true,
    status: true,
  });

  const fetchDropdowns = useCallback(async () => {
    try {
      const roleRes = await getRoles({ limit: 1000 });
      setRoleList(Array.isArray(roleRes?.data) ? roleRes.data : Array.isArray(roleRes) ? roleRes : []);
    } catch (err) {
      console.error("Gagal mengambil dropdown pengguna:", err);
    }
  }, []);

  const handleDownloadTemplate = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Template");
    worksheet.columns = [
      { header: "Kode Satuan Kerja", key: "Kode Satuan Kerja", width: 20 },
      { header: "Email", key: "Email", width: 30 },
      { header: "Password", key: "Password", width: 25 },
      { header: "Roles", key: "Roles", width: 35 },
    ];
    worksheet.addRow({
      "Kode Satuan Kerja": "1800",
      Email: "pegawai@bps.go.id",
      Password: "Password123!",
      Roles: "perjadin-pegawai,rapat-user",
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_import_pengguna.xlsx");
    document.body.appendChild(link);
    link.click();
    link.remove();
    showAlert.success("Template berhasil diunduh");
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      showAlert.loading("Sedang memproses file...");
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await file.arrayBuffer();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet || worksheet.rowCount <= 1) throw new Error("File Excel kosong atau format tidak valid");

      const response = await importPengguna(file);
      showAlert.success({ title: "Upload Berhasil", description: response.message || "Data berhasil diupload" });
      fetchData();
    } catch (error) {
      console.error("Upload failed:", error);
      showAlert.error({ title: "Gagal Upload", description: error.response?.data?.message || error.message });
    } finally {
      e.target.value = null;
    }
  };

  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter((k) => exportColumns[k]);
      const response = await exportPengguna({ columns: selectedColumns });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `data_pengguna_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setIsExportModalOpen(false);
      showAlert.success("Data berhasil diexport");
    } catch (error) {
      console.error("Export failed:", error);
      showAlert.error("Gagal melakukan export data");
    }
  };

  const handleAdd = () => {
    setModalMode("add");
    fetchDropdowns();
    setFormData({ satuan_kerja_kode: "", username: "", email: "", password: "", roles: [], status: 1 });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode("edit");
    fetchDropdowns();
    setFormData({
      ...item,
      satuan_kerja_kode: item.satuan_kerja_kode || item.pegawai?.satuan_kerja_kode || "",
      roles: Array.isArray(item.roles) ? item.roles.map((r) => r.name || r) : [],
      password: "",
      status: item.status ? 1 : 0,
    });
    setIsModalOpen(true);
  };

  const handleView = (item) => {
    setModalMode("view");
    setFormData({
      ...item,
      satuan_kerja_kode: item.satuan_kerja_kode || item.pegawai?.satuan_kerja_kode || "",
      roles: Array.isArray(item.roles) ? item.roles.map((r) => r.name || r) : [],
      status: item.status ? 1 : 0,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm("Apakah Anda yakin?", `Data pengguna ${item.username} akan dihapus.`);
    if (result.isConfirmed) {
      try {
        await deletePengguna(item.id);
        showAlert.success("Data berhasil dihapus");
        fetchData();
      } catch (error) {
        console.error("Delete failed:", error);
        showAlert.error("Gagal menghapus data");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === "add") {
        await createPengguna(formData);
        showAlert.success("Data berhasil ditambahkan");
      } else if (modalMode === "edit") {
        const dataToUpdate = { ...formData };
        if (!dataToUpdate.password) delete dataToUpdate.password;
        await updatePengguna(formData.id, dataToUpdate);
        showAlert.success("Data berhasil diperbarui");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Submit failed:", error);
      showAlert.error("Gagal menyimpan data: " + (error.response?.data?.message || error.message));
    }
  };

  return {
    user,
    hasPermission,
    filterSatkerId,
    setFilterSatkerId,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    roleList,
    satuanKerjaList,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    isExportModalOpen,
    setIsExportModalOpen,
    exportColumns,
    setExportColumns,
    handleDownloadTemplate,
    handleUploadTemplate,
    handleProcessExport,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
  };
};
