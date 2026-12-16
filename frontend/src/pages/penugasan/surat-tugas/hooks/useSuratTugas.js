import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { showAlert } from "../../../../lib/sweetalert";
import {
  getSuratTugasList,
  getSuratTugasDetail,
  deleteSuratTugas,
} from "../../../../services/perjalananDinasService";
import { useAuth } from "../../../../contexts/AuthContext";
import { checkRole } from "../../../../utils/roleHelper";
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';
import useDataTable from "../../../../hooks/useDataTable";
import useFilterTahunOptions from "../../../../hooks/useFilterTahunOptions";
import { useSatkerLookup } from "../../../../hooks/useMasterLookups";
import { useSuratTugasDocuments } from "./useSuratTugasDocuments";

/**
 * Custom Hook: useSuratTugas
 *
 * Mengelola state filter, fetching tabel surat tugas, modal pelaksana,
 * dan delegasi aksi dokumen/Excel ke useSuratTugasDocuments.
 */
export const useSuratTugas = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, hasPermission } = useAuth();

  const [filterSatkerId, setFilterSatkerId] = useState("");
  const [activeTab, setActiveTab] = useState(
    () => searchParams.get("tab") || searchParams.get("status") || ""
  );
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const { yearOptions } = useFilterTahunOptions();
  const { data: satuanKerjaOptions } = useSatkerLookup({ enabled: Boolean(user) });

  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedSuratTugas, setSelectedSuratTugas] = useState(null);
  const [pelaksanaList, setPelaksanaList] = useState([]);
  const [loadingPelaksana, setLoadingPelaksana] = useState(false);

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilterTahun((prev) => {
      const p = String(prev || "").trim();
      return !p || yearOptions.includes(p) ? p : yearOptions[yearOptions.length - 1];
    });
  }, [yearOptions]);

  useEffect(() => {
    if (!user || checkRole(user, ANY_ADMIN_ROLES)) return;
    const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
    if (userSatkerId) setFilterSatkerId(userSatkerId);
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
      }),
      [filterSatkerId, activeTab, filterTahun]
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
  const handleEdit = (item) => navigate(`/penugasan/surat-tugas/edit/${item.slug || item.id}`);
  const handleView = (item) => navigate(`/penugasan/surat-tugas/view/${item.slug || item.id}`);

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
      if (existing.length === 0) setPelaksanaList([]);
    } finally {
      setLoadingPelaksana(false);
    }
  };

  const handleClosePelaksana = () => {
    setIsPelaksanaModalOpen(false);
    setSelectedSuratTugas(null);
    setPelaksanaList([]);
  };

  const handleCopyPublicLink = (item) => {
    const baseUrl = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
    const url = `${baseUrl}/laporan-public/${item.public_token}`;
    navigator.clipboard.writeText(url).then(
      () => showAlert.success("Link berhasil disalin ke clipboard"),
      () => showAlert.error("Gagal menyalin link")
    );
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      "Apakah Anda yakin?",
      `Data surat tugas ${item.no_surat} akan dihapus.`
    );
    if (!result.isConfirmed) return;
    try {
      await deleteSuratTugas(item.slug || item.id);
      showAlert.success("Data berhasil dihapus");
      fetchData();
    } catch (error) {
      console.error("Gagal menghapus surat tugas:", error);
      showAlert.error("Gagal menghapus data");
    }
  };

  const documentActions = useSuratTugasDocuments(fetchData);

  return {
    user,
    hasPermission,
    filterSatkerId,
    setFilterSatkerId,
    activeTab,
    setActiveTab,
    filterTahun,
    setFilterTahun,
    yearOptions,
    satuanKerjaOptions,
    summary,
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleOpenPelaksana,
    handleClosePelaksana,
    selectedSuratTugas,
    pelaksanaList,
    loadingPelaksana,
    handleCopyPublicLink,
    isPelaksanaModalOpen,
    ...documentActions,
  };
};
