import { useState, useEffect, useMemo, useCallback } from "react";
import { showAlert } from "../../../../lib/sweetalert";
import useDataTable from "../../../../hooks/useDataTable";
import {
  getSatuanKerja,
  createSatuanKerja,
  updateSatuanKerja,
  deleteSatuanKerja,
  exportSatuanKerja,
  importSatuanKerja,
} from "../../../../services/satuanKerjaService";
import { getPegawaiList } from "../../../../services/pegawaiService";
import { useAuth } from "../../../../contexts/AuthContext";
import { checkRole } from "../../../../utils/roleHelper";
import { SUPERADMIN_ROLES } from '../../../../constants/roles';

const EMPTY_SATKER_FORM = {
  kode: "",
  nama: "",
  ibukota: "",
  alamat: "",
  kode_pos: "",
  telepon: "",
  email: "",
  website: "",
  kepala_nip_baru: null,
  status: 1,
};

const extractList = (res) =>
  Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : res?.data?.data || [];

/**
 * Custom Hook: useSatuanKerja
 *
 * Mengisolasi logika data table, dropdown Satker & Pegawai,
 * operasi CRUD, ekspor, dan impor Excel untuk Satuan Kerja.
 */
export const useSatuanKerja = () => {
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState("");
  const [pegawaiList, setPegawaiList] = useState([]);
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [initialKepalaLabel, setInitialKepalaLabel] = useState("");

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
    fetchService: getSatuanKerja,
    filterParams: useMemo(() => {
      if (!filterSatkerId) return {};
      const selected = satuanKerjaList.find(
        (s) => String(s.kode) === String(filterSatkerId) || String(s.id) === String(filterSatkerId)
      );
      return { search: selected?.kode || filterSatkerId };
    }, [filterSatkerId, satuanKerjaList]),
  });

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerId(user.satuan_kerja_kode || "");
    }
  }, [user]);

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const items = extractList(await getSatuanKerja({ limit: 10000 }));
        items.sort((a, b) => (a.kode || "").localeCompare(b.kode || "", undefined, { numeric: true }));
        setSatuanKerjaList(items);
      } catch (error) {
        console.error("Gagal mengambil data satuan kerja:", error);
      }
    };
    fetchDropdowns();
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState(EMPTY_SATKER_FORM);

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    kode: true, nama: true, ibukota: true, alamat: true, kode_pos: true,
    telepon: true, email: true, website: true, nama_kepala: true, status: true,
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
      { header: "Kode", key: "Kode", width: 15, style: { numFmt: "@" } },
      { header: "Nama", key: "Nama", width: 30, style: { numFmt: "@" } },
      { header: "Ibukota", key: "Ibukota", width: 20, style: { numFmt: "@" } },
      { header: "Alamat", key: "Alamat", width: 30, style: { numFmt: "@" } },
      { header: "Kode Pos", key: "Kode Pos", width: 15, style: { numFmt: "@" } },
      { header: "Telepon", key: "Telepon", width: 15, style: { numFmt: "@" } },
      { header: "Email", key: "Email", width: 25, style: { numFmt: "@" } },
      { header: "Website", key: "Website", width: 25, style: { numFmt: "@" } },
    ];
    worksheet.addRow({ Kode: "", Nama: "", Ibukota: "", Alamat: "", "Kode Pos": "", Telepon: "", Email: "", Website: "" });

    const buffer = await workbook.xlsx.writeBuffer();
    const url = window.URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_satuan_kerja.xlsx");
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

      const response = await importSatuanKerja(file);
      showAlert.success(response.data?.message || "Data berhasil diupload");
      fetchData();
    } catch (error) {
      console.error("Gagal mengunggah file satuan kerja:", error);
      showAlert.error("Gagal Upload: " + (error.response?.data?.message || error.message));
    } finally {
      e.target.value = null;
    }
  };

  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter((k) => exportColumns[k]);
      const response = await exportSatuanKerja({ columns: selectedColumns });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "data_satuan_kerja.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setIsExportModalOpen(false);
      showAlert.success("Data berhasil diexport");
    } catch (error) {
      console.error("Gagal ekspor data satuan kerja:", error);
      showAlert.error("Gagal melakukan export data");
    }
  };

  const openModalWithItem = (mode, item = null) => {
    setModalMode(mode);
    setFormData(
      item
        ? {
            ...item,
            kode: item.kode || "", nama: item.nama || "", ibukota: item.ibukota || "",
            kode_pos: item.kode_pos || "", telepon: item.telepon || "", email: item.email || "",
            website: item.website || "", alamat: item.alamat || "",
            kepala_nip_baru: item.kepala_nip_baru || null, status: item.status ? 1 : 0,
          }
        : EMPTY_SATKER_FORM
    );
    setInitialKepalaLabel(item?.nama_kepala || "");
    setIsModalOpen(true);
  };

  const handleAdd = () => openModalWithItem("add");
  const handleEdit = (item) => openModalWithItem("edit", item);
  const handleView = (item) => openModalWithItem("view", item);

  const handleDelete = async (item) => {
    const result = await showAlert.confirm("Apakah Anda yakin?", `Data satuan kerja ${item.nama} akan dihapus.`);
    if (!result.isConfirmed) return;
    try {
      await deleteSatuanKerja(item.id);
      showAlert.success("Data berhasil dihapus");
      fetchData();
    } catch (error) {
      console.error("Gagal menghapus satuan kerja:", error);
      showAlert.error("Gagal menghapus data");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === "add") {
        await createSatuanKerja(formData);
        showAlert.success("Data berhasil ditambahkan");
      } else if (modalMode === "edit") {
        await updateSatuanKerja(formData.id, formData);
        showAlert.success("Data berhasil diperbarui");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Gagal menyimpan satuan kerja:", error);
      showAlert.error("Gagal menyimpan data: " + (error.response?.data?.message || error.message));
    }
  };

  return {
    user, hasPermission, filterSatkerId, setFilterSatkerId, satuanKerjaList,
    pegawaiList, fetchPegawai, initialKepalaLabel, data, loading, search, sort,
    pagination, handleSort, handleSearch, handlePageChange, isModalOpen, setIsModalOpen,
    modalMode, formData, setFormData, isExportModalOpen, setIsExportModalOpen,
    exportColumns, setExportColumns, handleDownloadTemplate, handleUploadTemplate,
    handleProcessExport, handleAdd, handleEdit, handleView, handleDelete, handleSubmit,
  };
};
