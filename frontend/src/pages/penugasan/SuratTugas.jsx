import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Pencil,
  Trash2,
  FileText,
  FileSpreadsheet,
  Upload,
  Download,
  Info,
  Link,
  Copy,
  Layers,
  Coins,
  FileCheck,
  Clock,
  Star,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  Ban,
  Check,
} from "lucide-react";
import Layout from "../../components/layout/Layout";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Breadcrumb from "../../components/ui/Breadcrumb";
import PageHeader from "../../components/ui/PageHeader";
import PageLoading from "../../components/ui/PageLoading";
import Pagination from "../../components/ui/Pagination";
import TableToolbar from "../../components/ui/TableToolbar";
import Select from "../../components/ui/Select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui/Table";
import { showAlert } from "../../lib/sweetalert";
import {
  getSuratTugasList,
  getSuratTugasDetail,
  deleteSuratTugas,
  exportSuratTugas,
  generateSuratTugasWord,
  generateSuratTugasPdf,
  downloadSuratTugasPdf,
  uploadSuratTugasFile,
  downloadSuratTugasTemplate,
  importSuratTugas,
  generateSuratTugasPublicLink,
  revokeSuratTugasPublicLink,
  resetSuratTugasPublicPin,
} from "../../services/perjalananDinasService";
import { lookupSatuanKerja } from "../../services/satuanKerjaService";
import { useAuth } from "../../contexts/AuthContext";
import { checkRole } from "../../utils/roleHelper";
import { ADMIN_ROLES, ANY_ADMIN_ROLES, SUPERADMIN_ROLES, SURAT_TUGAS_ADMIN_ROLES } from '../../constants/roles';
import { formatDateRange } from "../../lib/dateUtils";
import PdfIcon from "../../components/ui/PdfIcon";
import useDataTable from "../../hooks/useDataTable";
import useFilterTahunOptions from "../../hooks/useFilterTahunOptions";

const SuratTugas = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, hasPermission } = useAuth();
  const isAdminOrSuperadmin = checkRole(user, ADMIN_ROLES);

  // State
  const [filterSatkerId, setFilterSatkerId] = useState("");
  const [activeTab, setActiveTab] = useState(
    () => searchParams.get("tab") || searchParams.get("status") || "",
  );
  const [filterTahun, setFilterTahun] = useState(
    String(new Date().getFullYear()),
  );
  const [filterTglSurat, setFilterTglSurat] = useState("");
  const { yearOptions } = useFilterTahunOptions();
  const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedSuratTugas, setSelectedSuratTugas] = useState(null);
  const [pelaksanaList, setPelaksanaList] = useState([]);
  const [loadingPelaksana, setLoadingPelaksana] = useState(false);

  // Public Link Modal State (khusus Admin & Superadmin)
  const [isPublicLinkModalOpen, setIsPublicLinkModalOpen] = useState(false);
  const [publicLinkTarget, setPublicLinkTarget] = useState(null);
  const [publicLinkDuration, setPublicLinkDuration] = useState(3); // 1, 3, atau 7 hari
  const [publicLinkLoading, setPublicLinkLoading] = useState(false);
  const [showRegenerateForm, setShowRegenerateForm] = useState(false);
  const [copiedPublicLink, setCopiedPublicLink] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    no_surat: true,
    tanggal_surat: true,
    maksud: true,
    tujuan: true,
    tgl_berangkat: true,
    tgl_pulang: true,
  });

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilterTahun((prev) => {
      const p = String(prev || "").trim();
      if (!p || yearOptions.includes(p)) return p;
      return yearOptions[yearOptions.length - 1];
    });
  }, [yearOptions]);

  // Fetch Options & Apply Global Satker Filter
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [satkerRes] = await Promise.all([
          lookupSatuanKerja({ per_page: 500, active_only: 1 }),
        ]);
        setSatuanKerjaOptions(satkerRes.data?.data || satkerRes.data || []);

        if (user && !checkRole(user, ANY_ADMIN_ROLES)) {
          const userSatkerId =
            user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
          if (userSatkerId) {
            setFilterSatkerId(userSatkerId);
          }
        }
      } catch (error) {
        console.error("Failed to fetch options:", error);
      }
    };
    if (user) fetchOptions();
  }, [user]);

  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse,
  } = useDataTable({
    fetchService: getSuratTugasList,
    initialSort: { key: "created_at", order: "desc" },
    filterParams: useMemo(
      () => ({
        satuan_kerja_kode: filterSatkerId,
        tab: activeTab,
        tahun: filterTahun,
        tgl_surat: filterTglSurat,
      }),
      [filterSatkerId, activeTab, filterTahun, filterTglSurat],
    ),
  });

  const summary = rawResponse?.data?.summary || rawResponse?.summary || {
    total: 0,
    ada_anggaran: 0,
    tanpa_anggaran: 0,
    ada_file: 0,
    belum_file: 0,
  };

  const handleAdd = () => navigate("/penugasan/surat-tugas/create");
  const handleEdit = (item) =>
    navigate(`/penugasan/surat-tugas/edit/${item.slug || item.id}`);
  const handleView = (item) =>
    navigate(`/penugasan/surat-tugas/view/${item.slug || item.id}`);

  const handleOpenPelaksana = async (item) => {
    setSelectedSuratTugas(item);
    setIsPelaksanaModalOpen(true);
    const existing = item.pelaksanas || item.pelaksana || [];
    if (existing.length > 0) {
      setPelaksanaList(existing);
      setLoadingPelaksana(false);
    } else {
      setLoadingPelaksana(true);
      setPelaksanaList([]);
    }
    try {
      const res = await getSuratTugasDetail(item.slug || item.id);
      const detail = res?.data || res;
      setPelaksanaList(detail?.pelaksanas || detail?.pelaksana || []);
    } catch (err) {
      console.error("Gagal memuat data pelaksana:", err);
      if (existing.length === 0) {
        setPelaksanaList([]);
      }
    } finally {
      setLoadingPelaksana(false);
    }
  };

  const getPublicLinkUrl = (token) => {
    const baseUrl = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
    return `${baseUrl}/laporan-public/${token}`;
  };

  const isPublicLinkValid = (item) => {
    const link = item?.active_public_link;
    if (!link || !link.token || !link.is_active) return false;
    if (typeof link.is_valid === "boolean") return link.is_valid;
    if (!link.expires_at) return false;
    return new Date(link.expires_at).getTime() > Date.now();
  };

  const formatExpiresAt = (isoString) => {
    if (!isoString) return "-";
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return (
        d.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }) +
        ", " +
        d.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }) +
        " WIB"
      );
    } catch {
      return isoString;
    }
  };

  const handleOpenPublicLinkModal = (item) => {
    setPublicLinkTarget(item);
    setPublicLinkDuration(3);
    setShowRegenerateForm(false);
    setCopiedPublicLink(false);
    setIsPublicLinkModalOpen(true);
  };

  const handleCopyGeneratedLink = (token) => {
    const url = getPublicLinkUrl(token);
    navigator.clipboard.writeText(url).then(
      () => {
        setCopiedPublicLink(true);
        showAlert.success("Link laporan publik berhasil disalin ke clipboard");
        setTimeout(() => setCopiedPublicLink(false), 2500);
      },
      () => showAlert.error("Gagal menyalin link"),
    );
  };

  const handleGeneratePublicLink = async () => {
    if (!publicLinkTarget) return;
    setPublicLinkLoading(true);
    try {
      const res = await generateSuratTugasPublicLink(
        publicLinkTarget.slug || publicLinkTarget.id,
        publicLinkDuration,
      );
      const linkData = res?.data || null;
      setPublicLinkTarget((prev) => ({
        ...prev,
        active_public_link: linkData,
      }));
      setShowRegenerateForm(false);
      showAlert.success(
        res?.message ||
          `Link laporan publik berhasil dibuat (berlaku ${publicLinkDuration} hari).`,
      );
      fetchData();
    } catch (error) {
      console.error("Generate public link failed:", error);
      showAlert.error(
        error.response?.data?.message ||
          "Gagal membuat link laporan publik.",
      );
    } finally {
      setPublicLinkLoading(false);
    }
  };

  const handleRevokePublicLink = async () => {
    if (!publicLinkTarget) return;
    const confirm = await showAlert.confirm(
      "Nonaktifkan Link Publik?",
      "Link laporan publik beserta PIN yang tersimpan akan dinonaktifkan sehingga tidak dapat diakses lagi.",
      "Ya, Nonaktifkan",
    );
    if (!confirm.isConfirmed) return;

    setPublicLinkLoading(true);
    try {
      const res = await revokeSuratTugasPublicLink(
        publicLinkTarget.slug || publicLinkTarget.id,
      );
      setPublicLinkTarget((prev) => ({
        ...prev,
        active_public_link: null,
      }));
      setShowRegenerateForm(false);
      showAlert.success(
        res?.message || "Link laporan publik berhasil dinonaktifkan.",
      );
      fetchData();
    } catch (error) {
      console.error("Revoke public link failed:", error);
      showAlert.error(
        error.response?.data?.message ||
          "Gagal menonaktifkan link laporan publik.",
      );
    } finally {
      setPublicLinkLoading(false);
    }
  };

  const handleResetPublicPin = async () => {
    if (!publicLinkTarget) return;
    const confirm = await showAlert.confirm(
      "Reset PIN 6 Digit?",
      "PIN yang sudah dibuat pelaksana akan dihapus. Pelaksana dapat membuat PIN 6 digit baru saat membuka link yang sama.",
      "Ya, Reset PIN",
    );
    if (!confirm.isConfirmed) return;

    setPublicLinkLoading(true);
    try {
      const res = await resetSuratTugasPublicPin(
        publicLinkTarget.slug || publicLinkTarget.id,
      );
      const linkData = res?.data || null;
      setPublicLinkTarget((prev) => ({
        ...prev,
        active_public_link: linkData || (prev.active_public_link ? { ...prev.active_public_link, has_pin: false } : null),
      }));
      showAlert.success(res?.message || "PIN 6 digit berhasil direset.");
      fetchData();
    } catch (error) {
      console.error("Reset public PIN failed:", error);
      showAlert.error(
        error.response?.data?.message || "Gagal mereset PIN laporan publik.",
      );
    } finally {
      setPublicLinkLoading(false);
    }
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      "Apakah Anda yakin?",
      `Data surat tugas ${item.no_surat} akan dihapus.`,
    );

    if (result.isConfirmed) {
      try {
        await deleteSuratTugas(item.slug || item.id);
        showAlert.success("Data berhasil dihapus");
        fetchData();
      } catch (error) {
        console.error("Delete failed:", error);
        showAlert.error("Gagal menghapus data");
      }
    }
  };

  const handleGenerateWord = async (item) => {
    try {
      const response = await generateSuratTugasWord(item.slug || item.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      const safeNoSurat = (item.no_surat || "")
        .toString()
        .replace(/[^\w-]/g, "_");
      const fileName = safeNoSurat
        ? `Surat_Tugas_${safeNoSurat}.docx`
        : `Surat_Tugas_${item.slug || item.id}.docx`;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Generate Word failed:", error);
      showAlert.error("Gagal generate dokumen Word");
    }
  };

  const handleUploadEttd = (item) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,.pdf";
    input.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      try {
        showAlert.loading("Sedang mengupload file...");
        await uploadSuratTugasFile(item.slug || item.id, file);
        showAlert.success("File surat tugas berhasil diupload");
        fetchData();
      } catch (error) {
        console.error("Upload ETTD failed:", error);
        showAlert.error("Gagal mengupload file surat tugas");
      }
    };
    input.click();
  };

  const handlePreviewPdf = (item) => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");
    const token = localStorage.getItem("token") || "";
    const slugOrId = item.slug || item.id;
    const url = `${apiBase}/perjalanan-dinas/surat-tugas/${slugOrId}/download?token=${encodeURIComponent(token)}`;
    window.open(url, "_blank");
  };

  const handleGeneratePdf = (item) => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");
    const token = localStorage.getItem("token") || "";
    const url = `${apiBase}/generations/surat-tugas/${item.slug}/generate-pdf?token=${encodeURIComponent(token)}`;
    window.open(url, "_blank");
  };

  const handleExportData = () => setIsExportModalOpen(true);
  const handleProcessExport = async () => {
    try {
      const selectedColumns = Object.keys(exportColumns).filter(
        (key) => exportColumns[key],
      );
      const response = await exportSuratTugas(selectedColumns);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "data_surat_tugas.xlsx");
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

  const handleDownloadTemplate = async () => {
    try {
      const response = await downloadSuratTugasTemplate();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Template_Import_Surat_Tugas.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Download template failed:", error);
      showAlert.error("Gagal mengunduh template");
    }
  };

  const handleImport = async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".xlsx,.xls,.csv";
    input.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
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
          const errors = error.response.data.errors;
          showAlert.error(errors.join("\n"));
        } else {
          showAlert.error(
            error.response?.data?.message || "Gagal mengimpor data",
          );
        }
      }
    };
    input.click();
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<FileText size={22} />}
          title="Surat Tugas"
          subtitle="Kelola data surat tugas penugasan."
          breadcrumbItems={[
            { label: "Home", to: "/", icon: "home" },
            { label: "Penugasan", to: "#" },
            { label: "Surat Tugas", to: "#" },
          ]}
        />

        <Card className="p-5">
          {/* Segmented Status Tabs / Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
            {[
              {
                key: '',
                label: 'Semua',
                count: summary.total,
                icon: <Layers size={14} />,
                activeClass: 'bg-primary text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              },
              {
                key: 'ada_anggaran',
                label: 'Ada Anggaran',
                count: summary.ada_anggaran,
                icon: <Coins size={14} />,
                activeClass: 'bg-emerald-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
              },
              {
                key: 'tanpa_anggaran',
                label: 'Tanpa Anggaran',
                count: summary.tanpa_anggaran,
                icon: <FileText size={14} />,
                activeClass: 'bg-slate-700 text-white dark:bg-slate-600 shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              },
              {
                key: 'ada_file',
                label: 'Sudah E-TTD',
                count: summary.ada_file,
                icon: <FileCheck size={14} />,
                activeClass: 'bg-blue-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
              },
              {
                key: 'belum_file',
                label: 'Belum E-TTD',
                count: summary.belum_file,
                icon: <Clock size={14} />,
                activeClass: 'bg-amber-600 text-white shadow-xs',
                inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700',
                badgeActiveClass: 'bg-white/20 text-white',
                badgeInactiveClass: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
              }
            ].map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                    isActive ? tab.activeClass : tab.inactiveClass
                  }`}
                >
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="font-semibold">{tab.label}</span>
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                      isActive ? tab.badgeActiveClass : tab.badgeInactiveClass
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            searchPlaceholder="Cari nomor surat, maksud, tujuan, lokasi..."
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaOptions}
            user={user}
            onAdd={
              checkRole(user, ADMIN_ROLES) ? handleAdd : null
            }
            addButtonLabel="Tambah"
            actionDropdownItems={[
              checkRole(user, SUPERADMIN_ROLES) && {
                key: "template",
                label: "Download Template Excel",
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              checkRole(user, SUPERADMIN_ROLES) && {
                key: "import",
                label: "Import Data Excel",
                icon: <Upload size={16} className="text-blue-600" />,
                onClick: handleImport,
              },
              hasPermission("perjalanan-dinas.surat-tugas.export") && {
                key: "export",
                label: "Export Data Excel",
                icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                onClick: handleExportData,
              },
            ].filter(Boolean)}
            extraFilters={
              <>
                <div className="w-full md:w-44">
                  <Input
                    type="date"
                    value={filterTglSurat}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilterTglSurat(val);
                      if (val && filterTahun && !val.startsWith(filterTahun)) {
                        setFilterTahun(val.slice(0, 4));
                      }
                      handlePageChange(1);
                    }}
                    title="Filter Tanggal Surat Tugas"
                    aria-label="Filter Tanggal Surat Tugas"
                  />
                </div>
                <div className="w-full md:w-36">
                  <Select
                    value={filterTahun}
                    onChange={(e) => {
                      setFilterTahun(e.target.value);
                      if (e.target.value && filterTglSurat && !filterTglSurat.startsWith(e.target.value)) {
                        setFilterTglSurat("");
                      }
                      handlePageChange(1);
                    }}
                  >
                    <option value="">Semua Tahun</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            }
          />

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">
                    No
                  </TableHeaderCell>
                  <TableHeaderCell className="w-60">
                    Nomor &amp; Tanggal Surat
                  </TableHeaderCell>
                  <TableHeaderCell>
                    Maksud &amp; Lokasi Kegiatan
                  </TableHeaderCell>
                  <TableHeaderCell className="text-center">
                    Pelaksana Tugas
                  </TableHeaderCell>
                  <TableHeaderCell>Sumber Pembebanan</TableHeaderCell>
                  <TableHeaderCell className="text-center">
                    <div>Status</div>
                    <div>E-TTD</div>
                  </TableHeaderCell>
                  <TableHeaderCell className="text-center w-28">
                    Aksi
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse">
                      <TableCell className="text-center">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-44"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-52"></div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-24 mx-auto"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-20 mx-auto"></div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24 mx-auto"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-10 text-gray-500 dark:text-gray-400"
                    >
                      Tidak ada data surat tugas
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((item, index) => {
                    const tujuanText =
                      item.tujuan_kegiatan || item.judul || item.maksud || "-";
                    const lokasiText = Array.isArray(item.lokasi_tujuan)
                      ? item.lokasi_tujuan.length
                        ? item.lokasi_tujuan.join(", ")
                        : "-"
                      : item.lokasi_tujuan || item.tujuan || "-";
                    const tglSurat =
                      item.tgl_surat || item.tanggal_surat || null;
                    const hasPembebanan = !!(
                      String(item.sumber_anggaran || "").trim() ||
                      String(item.kode_anggaran || "").trim()
                    );
                    const pelaksanas = item.pelaksanas || item.pelaksana || [];
                    const countPegawai = pelaksanas.filter(
                      (p) => !["mitra", "stakeholder"].includes((p.tipe_pelaksana || "").toLowerCase())
                    ).length;
                    const countMitra = pelaksanas.filter(
                      (p) => (p.tipe_pelaksana || "").toLowerCase() === "mitra"
                    ).length;
                    const countStakeholder = pelaksanas.filter(
                      (p) => (p.tipe_pelaksana || "").toLowerCase() === "stakeholder"
                    ).length;
                    const totalPelaksana =
                      item.jumlah_pelaksana ?? pelaksanas.length;

                    const userNipBaru =
                      user?.nip_baru || user?.pegawai?.nip_baru || null;
                    const pembuatNipBaru =
                      item.pembuat?.nip_baru || item.pembuat_nip_baru || null;
                    const permohonanPembuatNipBaru =
                      item.permohonan?.pembuat?.nip_baru ||
                      item.permohonan?.pembuat_nip_baru ||
                      null;
                    const isOwner =
                      !!userNipBaru &&
                      !!pembuatNipBaru &&
                      String(pembuatNipBaru) === String(userNipBaru) &&
                      !!permohonanPembuatNipBaru &&
                      String(pembuatNipBaru) === String(permohonanPembuatNipBaru);
                    const canGenerate =
                      checkRole(user, SUPERADMIN_ROLES) || isOwner;
                    const hasFileSurat = !!(
                      item.file_path || item.file_surat_tugas
                    );

                    return (
                      <TableRow
                        key={item.slug || item.id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                      >
                        {/* No */}
                        <TableCell className="text-center text-gray-500 dark:text-gray-400">
                          {(pagination.page - 1) * pagination.limit + index + 1}
                        </TableCell>

                        {/* Nomor & Tanggal Surat */}
                        <TableCell>
                          <div className="font-semibold text-gray-900 dark:text-white leading-snug">
                            {item.no_surat || "-"}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {tglSurat
                              ? formatDateRange(tglSurat, tglSurat)
                              : "-"}
                          </div>
                          {item.satuan_kerja?.nama && (
                            <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                              {item.satuan_kerja.nama}
                            </div>
                          )}
                        </TableCell>

                        {/* Maksud & Lokasi Kegiatan */}
                        <TableCell>
                          <div className="font-semibold text-gray-900 dark:text-white leading-snug">
                            {tujuanText}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
                            <span className="font-medium text-gray-700 dark:text-gray-300">Lokasi:</span> {lokasiText}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                            <span className="font-medium text-gray-700 dark:text-gray-300">Waktu:</span> {formatDateRange(
                              item.tgl_berangkat,
                              item.tgl_pulang,
                            )}
                          </div>
                        </TableCell>

                        {/* Pelaksana Tugas */}
                        <TableCell className="text-center">
                          {totalPelaksana === 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                              0 Pelaksana
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPelaksana(item)}
                              className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer group"
                              title="Klik untuk melihat daftar pelaksana"
                            >
                              {countPegawai > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                                  {countPegawai} Pegawai
                                </span>
                              )}
                              {countMitra > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 group-hover:bg-purple-200 dark:group-hover:bg-purple-800/60 transition-colors">
                                  {countMitra} Mitra
                                </span>
                              )}
                              {countStakeholder > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 group-hover:bg-amber-200 dark:group-hover:bg-amber-800/60 transition-colors">
                                  {countStakeholder} Stakeholder
                                </span>
                              )}
                              {countPegawai === 0 && countMitra === 0 && countStakeholder === 0 && totalPelaksana > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                                  {totalPelaksana} Pelaksana
                                </span>
                              )}
                            </button>
                          )}
                        </TableCell>

                        {/* Sumber Pembebanan */}
                        <TableCell>
                          {!hasPembebanan ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                              Tanpa Pembebanan
                            </span>
                          ) : (
                            <div>
                              <div className="font-medium text-gray-900 dark:text-white text-xs">
                                {item.sumber_anggaran || "-"}
                              </div>
                              {item.kode_anggaran && (
                                <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                  {item.kode_anggaran}
                                </div>
                              )}
                            </div>
                          )}
                        </TableCell>

                        {/* Status E-TTD */}
                        <TableCell className="text-center">
                          {hasFileSurat ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
                              <FileCheck size={12} />
                              Sudah
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                              <Clock size={12} />
                              Belum
                            </span>
                          )}
                        </TableCell>

                        {/* Aksi */}
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              intent="view"
                              onClick={() => handleView(item)}
                              title="Lihat Detail"
                              aria-label="Lihat Detail"
                            >
                              <Info size={20} />
                            </Button>

                            {isAdminOrSuperadmin && (
                              <Button
                                intent="view"
                                onClick={() => handleOpenPublicLinkModal(item)}
                                title={
                                  isPublicLinkValid(item)
                                    ? "Kelola Link Laporan Publik (Aktif)"
                                    : "Generate Link Laporan Publik"
                                }
                                aria-label="Link Laporan Publik"
                                className={
                                  isPublicLinkValid(item)
                                    ? "!text-emerald-600 !border-emerald-300 dark:!text-emerald-400 dark:!border-emerald-700"
                                    : ""
                                }
                              >
                                <Link size={20} />
                              </Button>
                            )}

                            {canGenerate && !hasFileSurat && (
                              <>
                                <Button
                                  intent="view"
                                  onClick={() => handleGeneratePdf(item)}
                                  title="Generate PDF"
                                  aria-label="Generate PDF"
                                >
                                  <PdfIcon width={20} height={20} />
                                </Button>
                                <Button
                                  intent="submit"
                                  onClick={() => handleUploadEttd(item)}
                                  title="Upload Surat Tugas E-TTD"
                                  aria-label="Upload Surat Tugas E-TTD"
                                >
                                  <Upload size={20} />
                                </Button>
                              </>
                            )}

                            {hasFileSurat && (
                              <Button
                                intent="view"
                                onClick={() => handlePreviewPdf(item)}
                                title="Lihat File Surat Tugas"
                                aria-label="Lihat File Surat Tugas"
                              >
                                <PdfIcon width={20} height={20} />
                              </Button>
                            )}

                            {checkRole(user, SUPERADMIN_ROLES) && (
                              <Button
                                intent="submit"
                                onClick={() => handleGenerateWord(item)}
                                title="Download File Word"
                                aria-label="Download File Word"
                              >
                                <FileText size={20} />
                              </Button>
                            )}

                            {(isOwner || checkRole(user, ADMIN_ROLES)) && (
                              <Button
                                intent="edit"
                                onClick={() => handleEdit(item)}
                                title="Edit Surat Tugas"
                                aria-label="Edit Surat Tugas"
                              >
                                <Pencil size={20} />
                              </Button>
                            )}

                            {checkRole(user, SURAT_TUGAS_ADMIN_ROLES) && (
                              <Button
                                intent="delete"
                                onClick={() => handleDelete(item)}
                                title="Hapus Surat Tugas"
                                aria-label="Hapus Surat Tugas"
                              >
                                <Trash2 size={20} />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.lastPage}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>
      </div>

      {/* Export Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Data"
        className="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Pilih kolom yang ingin diexport:
          </p>
          <div className="space-y-2">
            {Object.keys(exportColumns).map((key) => (
              <label
                key={key}
                className="flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={exportColumns[key]}
                  onChange={(e) =>
                    setExportColumns((prev) => ({
                      ...prev,
                      [key]: e.target.checked,
                    }))
                  }
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="text-sm capitalize">
                  {key.replace(/_/g, " ")}
                </span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setIsExportModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              onClick={handleProcessExport}
              className="bg-primary hover:bg-primary-dark text-white"
            >
              Export
            </Button>
          </div>
        </div>
      </Modal>

      {/* Pelaksana Modal */}
      <Modal
        isOpen={isPelaksanaModalOpen}
        onClose={() => {
          setIsPelaksanaModalOpen(false);
          setSelectedSuratTugas(null);
          setPelaksanaList([]);
        }}
        title="Daftar Pelaksana Surat Tugas"
        className="max-w-3xl"
      >
        {selectedSuratTugas && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800/70 rounded-xl p-3.5 text-sm space-y-1.5 border border-gray-100 dark:border-gray-700/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-gray-900 dark:text-white text-base">
                  {selectedSuratTugas.no_surat || '-'}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedSuratTugas.tgl_surat
                    ? formatDateRange(selectedSuratTugas.tgl_surat, selectedSuratTugas.tgl_surat)
                    : '-'}
                </div>
              </div>
              <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {selectedSuratTugas.tujuan_kegiatan || selectedSuratTugas.judul || selectedSuratTugas.maksud || '-'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-gray-200/60 dark:border-gray-700/60">
                <span>
                  Satuan Kerja: <span className="font-medium text-gray-700 dark:text-gray-300">{selectedSuratTugas.satuan_kerja?.nama || '-'}</span>
                </span>
                <span>
                  Lokasi: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {Array.isArray(selectedSuratTugas.lokasi_tujuan)
                      ? selectedSuratTugas.lokasi_tujuan.join(', ')
                      : selectedSuratTugas.lokasi_tujuan || selectedSuratTugas.tujuan || '-'}
                  </span>
                </span>
                <span>
                  Waktu: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {formatDateRange(selectedSuratTugas.tgl_berangkat, selectedSuratTugas.tgl_pulang)}
                  </span>
                </span>
              </div>
            </div>

            {loadingPelaksana && pelaksanaList.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                <Clock size={16} className="animate-spin mr-2" />
                Memuat data pelaksana...
              </div>
            ) : pelaksanaList.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                Tidak ada data pelaksana
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 text-sm">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                      <TableHeaderCell>Nama</TableHeaderCell>
                      <TableHeaderCell>Lokasi / Tujuan</TableHeaderCell>
                      <TableHeaderCell>Waktu</TableHeaderCell>
                      <TableHeaderCell className="text-center">Kehadiran</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pelaksanaList.map((p, idx) => {
                      const isMitra = (p.tipe_pelaksana || '').toLowerCase() === 'mitra';
                      const isStakeholder = (p.tipe_pelaksana || '').toLowerCase() === 'stakeholder';
                      const nama =
                        p.pegawai?.nama_gelar ||
                        p.pegawai?.nama ||
                        p.mitra?.nama ||
                        p.stakeholder?.nama_gelar ||
                        p.stakeholder?.nama ||
                        p.nama ||
                        p.nip_nik ||
                        '-';
                      const rawNipNik = p.pegawai?.nip_baru || p.mitra?.nik_nip || p.stakeholder?.nip || p.nip_nik || '-';
                      const nipNik = String(rawNipNik).startsWith('STK-') ? '-' : rawNipNik;
                      const lokasiTujuan = p.lokasi_tujuan || selectedSuratTugas.lokasi_tujuan || selectedSuratTugas.tujuan || '-';
                      const waktuText = formatDateRange(
                        p.tgl_berangkat || selectedSuratTugas.tgl_berangkat,
                        p.tgl_pulang || selectedSuratTugas.tgl_pulang
                      );
                      const isHadir = p.status_kehadiran === true || p.status_kehadiran === 1 || p.status_kehadiran === '1';

                      return (
                        <TableRow key={p.id || idx}>
                          <TableCell className="text-center text-gray-500 dark:text-gray-400 text-xs">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900 dark:text-white text-sm">
                                {nama}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                {nipNik}
                              </span>
                              <span
                                className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium ${
                                  isMitra
                                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                                    : isStakeholder
                                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                      : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                                }`}
                              >
                                {p.tipe_pelaksana || 'Organik'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-gray-700 dark:text-gray-300">
                              {Array.isArray(lokasiTujuan) ? lokasiTujuan.join(', ') : lokasiTujuan}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              {waktuText}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                isHadir
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                              }`}
                            >
                              {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPelaksanaModalOpen(false);
                  setSelectedSuratTugas(null);
                  setPelaksanaList([]);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Public Link Laporan Modal (Khusus Admin & Superadmin) */}
      <Modal
        isOpen={isPublicLinkModalOpen}
        onClose={() => {
          setIsPublicLinkModalOpen(false);
          setPublicLinkTarget(null);
          setShowRegenerateForm(false);
        }}
        title="Link Laporan Publik"
        className="max-w-xl"
      >
        {publicLinkTarget && (() => {
          const activeLink = publicLinkTarget.active_public_link;
          const linkActive = isPublicLinkValid(publicLinkTarget);

          return (
            <div className="space-y-4">
              {/* Ringkasan Surat Tugas */}
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 space-y-1">
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  No. Surat Tugas
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white font-mono">
                  {publicLinkTarget.no_surat}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
                  {publicLinkTarget.judul || publicLinkTarget.tujuan_kegiatan}
                </div>
              </div>

              {linkActive && !showRegenerateForm ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        <ShieldCheck size={15} /> Link Laporan Publik Aktif
                      </span>
                      <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        Berlaku s.d. {formatExpiresAt(activeLink.expires_at)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <code className="flex-1 text-xs bg-white dark:bg-gray-900 px-3 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 break-all text-gray-800 dark:text-gray-200">
                        {getPublicLinkUrl(activeLink.token)}
                      </code>
                      <Button
                        type="button"
                        intent="primary"
                        onClick={() => handleCopyGeneratedLink(activeLink.token)}
                        className="shrink-0 h-10 px-3.5 flex items-center gap-1.5 text-xs"
                      >
                        {copiedPublicLink ? <Check size={15} /> : <Copy size={15} />}
                        {copiedPublicLink ? "Tersalin" : "Salin"}
                      </Button>
                    </div>
                  </div>

                  {/* Status PIN Pelaksana */}
                  <div className="p-3.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                        <KeyRound size={14} className="text-primary" />
                        Status PIN 6 Digit Pelaksana
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {activeLink.has_pin
                          ? "Pelaksana sudah membuat PIN 6 digit untuk mengamankan akses laporan."
                          : "Belum dibuat. Pelaksana akan diminta membuat PIN 6 digit saat pertama kali membuka link."}
                      </p>
                    </div>
                    {activeLink.has_pin && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={publicLinkLoading}
                        onClick={handleResetPublicPin}
                        className="shrink-0 text-xs h-8 px-2.5"
                      >
                        <RefreshCw size={13} className="mr-1" />
                        Reset PIN
                      </Button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={publicLinkLoading}
                        onClick={() => setShowRegenerateForm(true)}
                        className="text-xs h-9 px-3"
                      >
                        <RefreshCw size={14} className="mr-1.5" />
                        Generate Ulang
                      </Button>
                      <Button
                        type="button"
                        intent="delete"
                        disabled={publicLinkLoading}
                        onClick={handleRevokePublicLink}
                        className="text-xs h-9 px-3 flex items-center gap-1.5"
                      >
                        <Ban size={14} />
                        Nonaktifkan
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsPublicLinkModalOpen(false)}
                      className="text-xs h-9 px-4"
                    >
                      Tutup
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-300 space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <Info size={14} /> Keamanan Akses Tanpa Login
                    </p>
                    <p>
                      Bagikan link yang dihasilkan kepada pelaksana tugas. Saat pertama kali membuka link, pelaksana wajib membuat <strong>PIN 6 digit</strong> (dan konfirmasi PIN), lalu memasukkan PIN tersebut untuk mengisi formulir laporan.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Pilih Batas Masa Berlaku Link <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { days: 1, label: "1 Hari", desc: "24 jam" },
                        { days: 3, label: "3 Hari", desc: "72 jam" },
                        { days: 7, label: "7 Hari", desc: "Maksimal" },
                      ].map((opt) => {
                        const active = publicLinkDuration === opt.days;
                        return (
                          <button
                            key={opt.days}
                            type="button"
                            onClick={() => setPublicLinkDuration(opt.days)}
                            className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                              active
                                ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                                : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-700 dark:text-gray-300"
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-[11px] opacity-75 mt-0.5">{opt.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {showRegenerateForm && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Catatan: Generate ulang akan menonaktifkan link lama dan membuat URL baru beserta reset PIN 6 digit pelaksana.
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
                    {showRegenerateForm ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowRegenerateForm(false)}
                        disabled={publicLinkLoading}
                      >
                        Kembali
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsPublicLinkModalOpen(false)}
                        disabled={publicLinkLoading}
                      >
                        Batal
                      </Button>
                    )}
                    <Button
                      type="button"
                      intent="primary"
                      onClick={handleGeneratePublicLink}
                      disabled={publicLinkLoading}
                      className="flex items-center gap-1.5"
                    >
                      <Link size={16} />
                      {publicLinkLoading ? "Memproses..." : "Generate Link Publik"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </Layout>
  );
};

export default SuratTugas;
