import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Download,
  Upload,
  Info,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  FileSpreadsheet,
  Check,
  X,
  UserCog,
  UserCheck,
  UserPlus,
  Building2,
  Mail,
  Key,
  Shield,
  Search,
  Users,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  ShieldAlert
} from "lucide-react";
import ExcelJS from "exceljs";
import Layout from "../../components/layout/Layout";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Modal from "../../components/ui/Modal";
import PageHeader from "../../components/ui/PageHeader";
import PageLoading from "../../components/ui/PageLoading";
import SearchableSelect from "../../components/ui/SearchableSelect";
import AsyncSearchableSelect from "../../components/ui/AsyncSearchableSelect";
import MultiSelect from "../../components/ui/MultiSelect";
import Pagination from "../../components/ui/Pagination";
import TableToolbar from "../../components/ui/TableToolbar";
import SummaryPillTabs from "../../components/ui/SummaryPillTabs";
import { showAlert } from "../../lib/sweetalert";
import useDataTable from "../../hooks/useDataTable";
import {
  getPenggunaList,
  createPengguna,
  updatePengguna,
  deletePengguna,
  exportPengguna,
  importPengguna,
  bulkAssignPenggunaRoles,
} from "../../services/penggunaService";
import BulkRoleModal from "./pengguna/components/BulkRoleModal";
import { lookupPegawai } from "../../services/pegawaiService";
import { useQueryClient } from '@tanstack/react-query';
import { rolesQuery } from "../../services/roleService";
import { satkerLookupQuery } from "../../services/satuanKerjaService";
import { useAuth } from "../../contexts/AuthContext";
import { checkRole, canManageResource } from "../../utils/roleHelper";
import { SUPERADMIN_ROLES, ANY_ADMIN_ROLES } from '../../constants/roles';

const Pengguna = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState("");
  const [filterRoleStatus, setFilterRoleStatus] = useState("");

  // Initial Data Fetching Hook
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
    fetchService: getPenggunaList,
    filterParams: React.useMemo(() => {
      const params = {};
      if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
      if (filterRoleStatus) params.role_status = filterRoleStatus;
      return params;
    }, [filterSatkerId, filterRoleStatus]),
  });

  const summary = rawResponse?.summary || {};
  const summaryTabs = React.useMemo(() => [
    {
      key: "all",
      label: "Semua",
      count: summary.total ?? pagination.total ?? 0,
      icon: <Users size={14} />,
      variant: "emerald",
    },
    {
      key: "dengan_role",
      label: "Sudah Ada Role",
      count: summary.dengan_role ?? summary.with_role ?? 0,
      icon: <UserCheck size={14} />,
      variant: "teal",
    },
    {
      key: "tanpa_role",
      label: "Belum Ada Role",
      count: summary.tanpa_role ?? summary.without_role ?? 0,
      icon: <ShieldAlert size={14} />,
      variant: "amber",
    },
  ], [summary, pagination.total]);

  // Dropdown Data
  const [roleList, setRoleList] = useState([]);
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);

  useEffect(() => {
    if (user) {
      if (!checkRole(user, SUPERADMIN_ROLES)) {
        setFilterSatkerId(
          user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode || "",
        );
      }
    }
  }, [user]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // 'add', 'edit', 'view'
  const [userType, setUserType] = useState("bps"); // 'bps' | 'non_bps'
  const [selectedPegawai, setSelectedPegawai] = useState(null);
  const [initialPegawaiLabel, setInitialPegawaiLabel] = useState("");
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);

  const [formData, setFormData] = useState({
    pegawai_id: null,
    pegawai_nip_baru: "",
    satuan_kerja_kode: "",
    username: "",
    email: "",
    password: "",
    roles: [],
    status: 1,
  });

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Bulk Role Assignment State
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [isBulkRoleModalOpen, setIsBulkRoleModalOpen] = useState(false);
  const [bulkRoleSubmitting, setBulkRoleSubmitting] = useState(false);
  const canBulkManageRoles =
    hasPermission("master.pengguna.update") && checkRole(user, ANY_ADMIN_ROLES);

  // Bersihkan pilihan saat halaman, pencarian, atau filter satker berubah
  useEffect(() => {
    setSelectedUserIds([]);
  }, [pagination.page, search, filterSatkerId]);

  const currentPageUserIds = data.map((item) => item.id);
  const isAllSelectedOnPage =
    currentPageUserIds.length > 0 &&
    currentPageUserIds.every((id) => selectedUserIds.includes(id));

  const handleToggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedUserIds(currentPageUserIds);
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleToggleSelectUser = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleBulkRoleSubmit = async ({ roles, mode, select_all_filtered }) => {
    setBulkRoleSubmitting(true);
    try {
      const response = await bulkAssignPenggunaRoles({
        user_ids: select_all_filtered ? [] : selectedUserIds,
        select_all_filtered,
        satuan_kerja_kode: filterSatkerId || undefined,
        search: search || undefined,
        roles,
        mode,
      });
      showAlert.success(
        response?.message || "Role pengguna berhasil diperbarui secara massal.",
      );
      setIsBulkRoleModalOpen(false);
      setSelectedUserIds([]);
      fetchData();
    } catch (error) {
      showAlert.error(
        error?.response?.data?.message ||
          "Gagal memperbarui role pengguna secara massal.",
      );
    } finally {
      setBulkRoleSubmitting(false);
    }
  };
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
      const [roleRes, satkerRes] = await Promise.all([
        queryClient.fetchQuery(rolesQuery({ limit: 1000 })),
        queryClient.fetchQuery(satkerLookupQuery({ per_page: 1000, active_only: 1 })),
      ]);

      if (satkerRes && Array.isArray(satkerRes.data)) {
        setSatuanKerjaList(satkerRes.data);
      } else if (Array.isArray(satkerRes)) {
        setSatuanKerjaList(satkerRes);
      } else if (
        satkerRes &&
        satkerRes.data &&
        Array.isArray(satkerRes.data.data)
      ) {
        setSatuanKerjaList(satkerRes.data.data);
      } else {
        setSatuanKerjaList([]);
      }

      if (roleRes && Array.isArray(roleRes.data)) {
        setRoleList(roleRes.data);
      } else if (Array.isArray(roleRes)) {
        setRoleList(roleRes);
      } else if (roleRes && roleRes.data && Array.isArray(roleRes.data.data)) {
        setRoleList(roleRes.data.data);
      } else {
        setRoleList([]);
      }
    } catch (error) {
      console.error("Failed to fetch dropdowns:", error);
      setRoleList([]);
    }
  }, []);

  useEffect(() => {
    fetchDropdowns();
  }, [fetchDropdowns]);

  const handleDownloadTemplate = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Template");

    worksheet.columns = [
      {
        header: "Kode Satuan Kerja",
        key: "kode_satuan_kerja",
        width: 20,
        style: { numFmt: "@" },
      },
      { header: "Email", key: "email", width: 30, style: { numFmt: "@" } },
      {
        header: "Password",
        key: "password",
        width: 20,
        style: { numFmt: "@" },
      },
      { header: "Roles", key: "roles", width: 30, style: { numFmt: "@" } },
    ];

    worksheet.addRow({
      kode_satuan_kerja: "12345",
      email: "user@example.com",
      password: "password123",
      roles: "user,operator",
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_pengguna.xlsx");
    document.body.appendChild(link);
    link.click();
    link.remove();

    showAlert.success("Template berhasil diunduh");
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      // 1. Cek ekstensi file
      const validExtensions = [".xlsx", ".xls"];
      const fileExtension = file.name
        .substring(file.name.lastIndexOf("."))
        .toLowerCase();
      if (!validExtensions.includes(fileExtension)) {
        throw new Error("Format file harus .xlsx atau .xls");
      }

      // Show loading
      showAlert.loading("Sedang memproses file...");

      // 2. Baca file dengan ExcelJS untuk validasi header
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await file.arrayBuffer();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.getWorksheet(1);

      if (!worksheet) {
        throw new Error("Worksheet tidak ditemukan");
      }

      // 3. Cek Header
      const expectedHeaders = [
        "Kode Satuan Kerja",
        "Email",
        "Password",
        "Roles",
      ];

      const headerRow = worksheet.getRow(1);
      const headers = [];

      headerRow.eachCell((cell) => {
        headers.push(cell.value);
      });

      const missingHeaders = expectedHeaders.filter(
        (h) => !headers.includes(h),
      );
      if (missingHeaders.length > 0) {
        throw new Error(
          `Format header tidak sesuai. Header yang hilang: ${missingHeaders.join(", ")}`,
        );
      }

      // 4. Cek apakah ada data (baris > 1)
      if (worksheet.rowCount <= 1) {
        throw new Error("File Excel kosong (tidak ada data)");
      }

      // 5. Jika validasi lolos, kirim file mentah ke backend
      const response = await importPengguna(file);
      showAlert.success({
        title: "Upload Berhasil",
        description: response.message || "Data berhasil diupload",
      });
      fetchData();
    } catch (error) {
      console.error("Upload failed:", error);
      showAlert.error({
        title: "Gagal Upload",
        description: error.response?.data?.message || error.message,
      });
    } finally {
      e.target.value = null;
    }
  };

  const handleExportData = () => {
    setIsExportModalOpen(true);
  };

  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter(
        (key) => exportColumns[key],
      );

      const params = {
        columns: selectedColumns,
      };

      const response = await exportPengguna(params);

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `data_pengguna_${new Date().getTime()}.xlsx`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();

      setIsExportModalOpen(false);
      showAlert.success({
        title: "Export Berhasil",
        description: "Data berhasil diexport",
      });
    } catch (error) {
      console.error("Export failed:", error);
      showAlert.error({
        title: "Gagal Export",
        description: "Gagal melakukan export data",
      });
    }
  };

  const fetchPegawaiOptions = async (searchTerm = "") => {
    try {
      const res = await lookupPegawai({
        search: searchTerm,
        per_page: 25,
        active_only: 1,
      });
      let items = [];
      if (res && Array.isArray(res.data)) {
        items = res.data;
      } else if (Array.isArray(res)) {
        items = res;
      } else if (res && res.data && Array.isArray(res.data.data)) {
        items = res.data.data;
      }
      return items.map((p) => {
        const satkerName = p.satuan_kerja?.nama || p.satuan_kerja_kode || "";
        const nipDisplay = p.nip_baru || p.nip_lama || "-";
        return {
          label: `[${nipDisplay}] ${p.nama_gelar || p.nama} - ${satkerName}`,
          value: p.id,
          rawPegawai: p,
        };
      });
    } catch (err) {
      console.error("Failed to lookup pegawai:", err);
      return [];
    }
  };

  const handleAdd = () => {
    setModalMode("add");
    setUserType("bps");
    setSelectedPegawai(null);
    setInitialPegawaiLabel("");
    setShowAdvancedSettings(false);
    fetchDropdowns();
    setFormData({
      pegawai_id: null,
      pegawai_nip_baru: "",
      username: "",
      email: "",
      password: "Password123!",
      satuan_kerja_kode: "",
      roles: [],
      status: 1,
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode("edit");
    setUserType(item.pegawai || item.pegawai_nip_baru ? "bps" : "non_bps");
    setSelectedPegawai(item.pegawai || null);
    setInitialPegawaiLabel(
      item.pegawai
        ? `[${item.pegawai.nip_baru || '-'}] ${item.pegawai.nama_gelar || item.pegawai.nama}`
        : ""
    );
    setShowAdvancedSettings(false);
    fetchDropdowns();
    setFormData({
      ...item,
      pegawai_nip_baru: item.pegawai_nip_baru || item.pegawai?.nip_baru || "",
      satuan_kerja_kode:
        item.satuan_kerja_kode || item.pegawai?.satuan_kerja_kode || "",
      roles: Array.isArray(item.roles)
        ? item.roles.map((r) => r.name || r)
        : [],
      password: "",
      status: item.status ? 1 : 0,
    });
    setIsModalOpen(true);
  };

  const handleView = (item) => {
    setModalMode("view");
    setUserType(item.pegawai || item.pegawai_nip_baru ? "bps" : "non_bps");
    setSelectedPegawai(item.pegawai || null);
    setInitialPegawaiLabel(
      item.pegawai
        ? `[${item.pegawai.nip_baru || '-'}] ${item.pegawai.nama_gelar || item.pegawai.nama}`
        : ""
    );
    setShowAdvancedSettings(false);
    setFormData({
      ...item,
      pegawai_nip_baru: item.pegawai_nip_baru || item.pegawai?.nip_baru || "",
      satuan_kerja_kode:
        item.satuan_kerja_kode || item.pegawai?.satuan_kerja_kode || "",
      roles: Array.isArray(item.roles)
        ? item.roles.map((r) => r.name || r)
        : [],
      status: item.status ? 1 : 0,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      "Apakah Anda yakin?",
      `Data pengguna ${item.username} akan dihapus.`,
    );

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

    if (modalMode === "add" && userType === "bps" && !selectedPegawai) {
      showAlert.error("Silakan cari dan pilih data pegawai BPS terlebih dahulu.");
      return;
    }

    if (!formData.roles || formData.roles.length === 0) {
      showAlert.error("Harap pilih minimal satu role untuk pengguna.");
      return;
    }

    if (!formData.username) {
      showAlert.error("Username pengguna wajib diisi.");
      return;
    }

    if (!formData.email) {
      showAlert.error("Email pengguna wajib diisi.");
      return;
    }

    if (modalMode === "add" && (!formData.password || formData.password.length < 8)) {
      showAlert.error("Password wajib diisi minimal 8 karakter.");
      return;
    }

    try {
      if (modalMode === "add") {
        await createPengguna(formData);
        showAlert.success("Pengguna berhasil ditambahkan");
      } else if (modalMode === "edit") {
        const dataToUpdate = { ...formData };
        if (!dataToUpdate.password) {
          delete dataToUpdate.password;
        }
        await updatePengguna(formData.id, dataToUpdate);
        showAlert.success("Data pengguna berhasil diperbarui");
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Submit failed:", error);
      const validationErrors = error.response?.data?.errors;
      const firstValidationMsg =
        validationErrors && typeof validationErrors === "object"
          ? Object.values(validationErrors).flat().filter(Boolean).join(" ")
          : "";
      showAlert.error(
        "Gagal menyimpan data: " +
          (firstValidationMsg ||
            error.response?.data?.message ||
            error.message),
      );
    }
  };

  const totalPages = pagination.lastPage || 1;

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<UserCog size={22} />}
          title="Master Pengguna"
          subtitle="Kelola data pengguna di sini."
          breadcrumbItems={[
            { label: "Home", to: "/", icon: "home" },
            { label: "Master Data", to: "#" },
            { label: "Pengguna", to: "#" },
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterRoleStatus || "all"}
            onChange={(key) => {
              setFilterRoleStatus(key === "all" ? "" : key);
              handlePageChange(1);
            }}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList}
            onAdd={hasPermission("master.pengguna.create") ? handleAdd : undefined}
            addButtonLabel="Tambah"
            actionDropdownItems={[
              hasPermission("master.pengguna.import") && {
                key: "template",
                label: "Download Template Excel",
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              hasPermission("master.pengguna.import") && {
                key: "upload",
                label: "Upload / Import Data Excel",
                icon: <Upload size={16} className="text-blue-600" />,
                isFileUpload: true,
                fileAccept: ".xlsx, .xls",
                onFileChange: handleUploadTemplate,
              },
              hasPermission("master.pengguna.export") &&
                checkRole(user, ANY_ADMIN_ROLES) && {
                  key: "export",
                  label: "Export Data Excel",
                  icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                  onClick: handleExportData,
                },
            ].filter(Boolean)}
          />

          {/* Bulk Action Bar */}
          {canBulkManageRoles && selectedUserIds.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 dark:bg-primary/10">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-100">
                <CheckCircle2 size={18} className="text-primary" />
                <span>
                  <strong>{selectedUserIds.length}</strong> pengguna dipilih pada halaman ini
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  leftIcon={<Shield size={15} />}
                  onClick={() => setIsBulkRoleModalOpen(true)}
                >
                  Kelola Role Massal
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<X size={15} />}
                  onClick={() => setSelectedUserIds([])}
                >
                  Batal Pilih
                </Button>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
                <tr>
                  {canBulkManageRoles && (
                    <th className="w-10 px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelectedOnPage}
                        onChange={handleToggleSelectAll}
                        aria-label="Pilih semua pengguna di halaman ini"
                        className="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary"
                      />
                    </th>
                  )}
                  <th className="px-4 py-3 font-semibold tracking-wide">No</th>
                  <th className="px-4 py-3 font-semibold tracking-wide">
                    Satuan Kerja
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide">
                    Pegawai
                  </th>
                  <th
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort("username")}
                  >
                    <div className="flex items-center gap-2">
                      Username
                      <span className="text-gray-400">
                        {sort.key === "username" &&
                          (sort.order === "asc" ? (
                            <ChevronUp size={20} />
                          ) : (
                            <ChevronDown size={20} />
                          ))}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide">
                    Email
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide">
                    Roles
                  </th>
                  <th
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort("status")}
                  >
                    <div className="flex items-center gap-2">
                      Status
                      <span className="text-gray-400">
                        {sort.key === "status" &&
                          (sort.order === "asc" ? (
                            <ChevronUp size={20} />
                          ) : (
                            <ChevronDown size={20} />
                          ))}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide text-center">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  // Skeleton Loading
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr
                      key={index}
                      className="animate-pulse bg-white dark:bg-gray-800"
                    >
                      {canBulkManageRoles && (
                        <td className="px-4 py-2 text-center">
                          <div className="mx-auto h-4 w-4 rounded bg-gray-200 dark:bg-gray-700"></div>
                        </td>
                      )}
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex justify-center gap-2">
                          <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                          <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                          <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canBulkManageRoles ? 9 : 8}
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      Tidak ada data ditemukan
                    </td>
                  </tr>
                ) : (
                  data.map((item, index) => (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        selectedUserIds.includes(item.id)
                          ? "bg-primary/5 dark:bg-primary/10"
                          : "bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50"
                      }`}
                    >
                      {canBulkManageRoles && (
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedUserIds.includes(item.id)}
                            onChange={() => handleToggleSelectUser(item.id)}
                            aria-label={`Pilih ${item.username}`}
                            className="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary"
                          />
                        </td>
                      )}
                      <td className="px-4 py-2 text-gray-500">
                        {(pagination.page - 1) * pagination.limit + index + 1}
                      </td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                        {item.satuan_kerja?.nama ||
                          item.satuan_kerja_nama ||
                          "-"}
                      </td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                        {item.pegawai?.nama || item.nama_pegawai || "-"}
                      </td>
                      <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">
                        {item.username}
                      </td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                        {item.email || "-"}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex flex-wrap gap-1">
                          {item.roles && item.roles.length > 0 ? (
                            item.roles.map((role, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                              >
                                {role.name || role}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.status === true
                              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {item.status === true ? "Aktif" : "Tidak Aktif"}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {hasPermission("master.pengguna.view") && (
                            <Button
                              intent="view"
                              onClick={() => handleView(item)}
                              title="Detail"
                            >
                              <Info size={18} />
                            </Button>
                          )}
                          {canManageResource(
                            user,
                            item,
                            hasPermission("master.pengguna.update"),
                          ) && (
                            <Button
                              intent="edit"
                              onClick={() => handleEdit(item)}
                              title="Edit"
                            >
                              <Pencil size={18} />
                            </Button>
                          )}
                          {canManageResource(
                            user,
                            item,
                            hasPermission("master.pengguna.delete"),
                          ) && (
                            <Button
                              intent="delete"
                              onClick={() => handleDelete(item)}
                              title="Hapus"
                            >
                              <Trash2 size={18} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={totalPages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>

        {/* Form Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={`${modalMode === "add" ? "Tambah" : modalMode === "edit" ? "Edit" : "Detail"} Pengguna`}
          className="max-w-3xl"
        >
          {modalMode === "add" && (
            <div className="flex border-b border-gray-200 dark:border-gray-700 mb-5">
              <button
                type="button"
                onClick={() => {
                  setUserType("bps");
                  setFormData((prev) => ({ ...prev, roles: [] }));
                }}
                className={`pb-3 px-4 text-sm font-medium border-b-2 flex items-center gap-2 transition-colors ${
                  userType === "bps"
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                }`}
              >
                <UserCheck size={16} />
                Pegawai BPS
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserType("non_bps");
                  setSelectedPegawai(null);
                  setInitialPegawaiLabel("");
                }}
                className={`pb-3 px-4 text-sm font-medium border-b-2 flex items-center gap-2 transition-colors ${
                  userType === "non_bps"
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                }`}
              >
                <UserPlus size={16} />
                Bukan Pegawai (Manual)
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            {modalMode === "add" && userType === "bps" ? (
              <>
                <div className="bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-xl p-3 text-xs text-sky-800 dark:text-sky-300">
                  <p className="font-semibold mb-1 flex items-center gap-1.5">
                    <Info size={14} /> Tambah Pengguna Pegawai BPS
                  </p>
                  <p>
                    Ketik nama, username, NIP lama, atau NIP baru pegawai BPS. Sistem otomatis mengisi username, email, dan satuan kerja. Anda cukup memilih role yang diberikan.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Cari Pegawai BPS <span className="text-red-500">*</span>
                  </label>
                  <AsyncSearchableSelect
                    loadOptions={fetchPegawaiOptions}
                    value={formData.pegawai_id}
                    onChange={(val, option) => {
                      if (option && option.rawPegawai) {
                        const p = option.rawPegawai;
                        setSelectedPegawai(p);
                        const uname = p.email_bps
                          ? p.email_bps.split("@")[0]
                          : p.nip_baru ||
                            (p.nama || "")
                              .toLowerCase()
                              .replace(/[^a-z0-9]/g, "");
                        const mail =
                          p.email_bps ||
                          (p.nip_baru ? `${p.nip_baru}@bps.go.id` : "");
                        setFormData((prev) => ({
                          ...prev,
                          pegawai_id: p.id,
                          pegawai_nip_baru: p.nip_baru,
                          username: uname,
                          email: mail,
                          satuan_kerja_kode: p.satuan_kerja_kode || "",
                          password: prev.password || "Password123!",
                        }));
                      }
                    }}
                    placeholder="Ketik nama, username, NIP lama, atau NIP baru..."
                    initialLabel={initialPegawaiLabel}
                  />
                </div>

                {selectedPegawai && (
                  <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {selectedPegawai.nama_gelar || selectedPegawai.nama}
                        </span>
                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 flex items-center gap-1">
                          <CheckCircle2 size={12} /> Pegawai Terpilih
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-300 flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          NIP: <strong className="font-mono">{selectedPegawai.nip_baru}</strong>{" "}
                          {selectedPegawai.nip_lama ? `(${selectedPegawai.nip_lama})` : ""}
                        </span>
                        <span>
                          Email: <strong>{selectedPegawai.email_bps || "-"}</strong>
                        </span>
                        <span>
                          Satker: <strong>{selectedPegawai.satuan_kerja?.nama || selectedPegawai.satuan_kerja_kode}</strong>
                        </span>
                        <span>
                          Jabatan: <strong>{selectedPegawai.jabatan || "-"}</strong>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPegawai(null);
                        setInitialPegawaiLabel("");
                        setFormData((prev) => ({
                          ...prev,
                          pegawai_id: null,
                          pegawai_nip_baru: "",
                          username: "",
                          email: "",
                          satuan_kerja_kode: "",
                        }));
                      }}
                      className="text-xs text-rose-600 hover:text-rose-700 font-medium shrink-0 self-start sm:self-center flex items-center gap-1"
                    >
                      <RotateCcw size={12} /> Ganti Pegawai
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Role Pengguna <span className="text-red-500">*</span>
                  </label>
                  <MultiSelect
                    options={[...roleList]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((r) => ({ label: r.name, value: r.name }))}
                    value={formData.roles || []}
                    onChange={(roles) =>
                      setFormData((prev) => ({ ...prev, roles }))
                    }
                    placeholder="Pilih satu atau beberapa role..."
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Pilih hak akses role yang diberikan ke pengguna ini.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Status Akun
                  </label>
                  <select
                    value={formData.status ? 1 : 0}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: parseInt(e.target.value) === 1,
                      }))
                    }
                    className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white text-sm"
                  >
                    <option value={1}>Aktif</option>
                    <option value={0}>Tidak Aktif</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                    className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
                  >
                    <ChevronRight
                      size={14}
                      className={`transform transition-transform ${showAdvancedSettings ? "rotate-90" : ""}`}
                    />
                    {showAdvancedSettings
                      ? "Sembunyikan Pengaturan Akun Lanjutan"
                      : "Lihat / Sesuaikan Akun Lanjutan (Username & Password)"}
                  </button>
                  {showAdvancedSettings && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 text-xs">
                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          value={formData.username}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              username: e.target.value,
                            }))
                          }
                          className="w-full h-9 px-3 border border-gray-300 dark:border-gray-600 rounded-lg text-xs dark:bg-gray-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Password Lokal
                        </label>
                        <input
                          type="password"
                          name="local_password"
                          autoComplete="new-password"
                          value={formData.password}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              password: e.target.value,
                            }))
                          }
                          placeholder="Minimal 8 karakter"
                          className="w-full h-9 px-3 border border-gray-300 dark:border-gray-600 rounded-lg text-xs dark:bg-gray-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                          className="w-full h-9 px-3 border border-gray-300 dark:border-gray-600 rounded-lg text-xs dark:bg-gray-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Satuan Kerja
                        </label>
                        <input
                          type="text"
                          value={formData.satuan_kerja_kode || ""}
                          disabled
                          className="w-full h-9 px-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-xs dark:text-gray-300"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Username <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        username: e.target.value,
                      }))
                    }
                    disabled={modalMode !== "add"}
                    className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm dark:bg-gray-800 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Password{" "}
                    {modalMode === "edit" ? (
                      <span className="text-[10px] text-gray-400 font-normal ml-1">
                        (kosongkan jika tidak diubah)
                      </span>
                    ) : (
                      <span className="text-red-500">*</span>
                    )}
                  </label>
                  <input
                    type="password"
                    name="user_new_password"
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    disabled={modalMode === "view"}
                    placeholder={modalMode === "edit" ? "••••••••" : "Minimal 8 karakter"}
                    className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm dark:bg-gray-800 dark:text-white"
                    required={modalMode === "add"}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    disabled={modalMode === "view"}
                    className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm dark:bg-gray-800 dark:text-white"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Satuan Kerja
                  </label>
                  <SearchableSelect
                    options={satuanKerjaList.map((s) => ({
                      label: `[${s.kode}] ${s.nama}`,
                      value: s.kode,
                    }))}
                    value={formData.satuan_kerja_kode}
                    onChange={(val) =>
                      setFormData((prev) => ({ ...prev, satuan_kerja_kode: val }))
                    }
                    placeholder="Pilih Satuan Kerja"
                    disabled={modalMode === "view"}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Role Pengguna <span className="text-red-500">*</span>
                  </label>
                  <MultiSelect
                    options={[...roleList]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((r) => ({ label: r.name, value: r.name }))}
                    value={formData.roles || []}
                    onChange={(roles) =>
                      setFormData((prev) => ({ ...prev, roles }))
                    }
                    placeholder="Pilih satu atau beberapa role..."
                    disabled={modalMode === "view"}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Pilih satu atau beberapa role hak akses dalam bentuk dropdown multiple selection.
                  </p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Status Akun
                  </label>
                  <select
                    value={formData.status ? 1 : 0}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: parseInt(e.target.value) === 1,
                      }))
                    }
                    disabled={modalMode === "view"}
                    className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm dark:bg-gray-800 dark:text-white"
                  >
                    <option value={1}>Aktif</option>
                    <option value={0}>Tidak Aktif</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                Batal
              </Button>
              {modalMode !== "view" && (
                <Button type="submit" intent="submit">
                  Simpan
                </Button>
              )}
            </div>
          </form>
        </Modal>

        {/* Export Modal */}
        <Modal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          title="Export Data Pengguna"
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Pilih kolom yang ingin diexport ke dalam file Excel.
            </p>

            <div className="grid grid-cols-2 gap-3">
              {Object.entries(exportColumns).map(([key, value]) => (
                <label
                  key={key}
                  className="flex items-center space-x-3 cursor-pointer p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50"
                >
                  <input
                    type="checkbox"
                    checked={value}
                    onChange={() =>
                      setExportColumns((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }))
                    }
                    className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                    {key.replace(/_/g, " ")}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExportModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                onClick={handleProcessExport}
                className="flex items-center gap-2"
              >
                <Download size={20} />
                Export
              </Button>
            </div>
          </div>
        </Modal>

        {/* Bulk Role Assignment Modal */}
        <BulkRoleModal
          isOpen={isBulkRoleModalOpen}
          onClose={() => setIsBulkRoleModalOpen(false)}
          selectedCount={selectedUserIds.length}
          totalFilteredCount={pagination.total}
          roleOptions={[...roleList]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((r) => ({ label: r.name, value: r.name }))}
          submitting={bulkRoleSubmitting}
          onSubmit={handleBulkRoleSubmit}
        />
      </div>
    </Layout>
  );
};

export default Pengguna;
