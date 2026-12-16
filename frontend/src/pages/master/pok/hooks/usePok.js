import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../../../../lib/sweetalert";
import useDataTable from "../../../../hooks/useDataTable";
import useFilterTahunOptions from "../../../../hooks/useFilterTahunOptions";
import { useSatkerLookup } from "../../../../hooks/useMasterLookups";
import { getPOK, createPOK, updatePOK, deletePOK } from "../../../../services/pokService";
import { useAuth } from "../../../../contexts/AuthContext";
import { checkRole } from "../../../../utils/roleHelper";
import { SUPERADMIN_ROLES } from '../../../../constants/roles';
import { usePokExcel } from "./usePokExcel";

const createEmptyPokForm = (tahun, satkerKode = "") => ({
  tahun_anggaran: tahun || new Date().getFullYear(),
  satuan_kerja_kode: satkerKode,
  kode_program: "",
  nama_program: "",
  kode_kegiatan: "",
  nama_kegiatan: "",
  kode_output: "",
  nama_output: "",
  kode_sub_output: "",
  nama_sub_output: "",
  kode_komponen: "",
  nama_komponen: "",
  kode_sub_komponen: "",
  nama_sub_komponen: "",
  kode_akun: "",
  nama_akun: "",
  detil: "",
});

const mapItemToPokForm = (item) => ({
  tahun_anggaran: item.tahun_anggaran,
  satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode || "",
  kode_program: item.kode_program,
  nama_program: item.nama_program,
  kode_kegiatan: item.kode_kegiatan,
  nama_kegiatan: item.nama_kegiatan,
  kode_output: item.kode_output,
  nama_output: item.nama_output,
  kode_sub_output: item.kode_sub_output,
  nama_sub_output: item.nama_sub_output,
  kode_komponen: item.kode_komponen,
  nama_komponen: item.nama_komponen,
  kode_sub_komponen: item.kode_sub_komponen,
  nama_sub_komponen: item.nama_sub_komponen,
  kode_akun: item.kode_akun,
  nama_akun: item.nama_akun,
  detil: item.detil,
});

/**
 * Custom Hook: usePok
 *
 * Mengisolasi state filter, tahun anggaran, fetching POK, modal dialog, dan CRUD.
 * Operasi Excel didelegasikan ke usePokExcel.
 */
export const usePok = () => {
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState("");
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const { yearOptions } = useFilterTahunOptions();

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
    fetchService: getPOK,
    filterParams: {
      satuan_kerja_kode: filterSatkerId,
      tahun_anggaran: filterTahun,
    },
  });

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilterTahun((prev) => {
      const p = String(prev || "").trim();
      return !p || yearOptions.includes(p) ? p : yearOptions[yearOptions.length - 1];
    });
  }, [yearOptions]);

  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [selectedItem, setSelectedItem] = useState(null);
  const [formData, setFormData] = useState(() => createEmptyPokForm(new Date().getFullYear()));
  const { data: satuanKerjaList } = useSatkerLookup();

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerId(user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode || "");
    }
  }, [user]);

  const handleCreate = () => {
    setModalMode("create");
    setSelectedItem(null);
    setFormData(createEmptyPokForm(filterTahun, filterSatkerId));
    setIsModalOpen(true);
  };

  const openModalWithItem = (mode, item) => {
    setModalMode(mode);
    setSelectedItem(item);
    setFormData(mapItemToPokForm(item));
    setIsModalOpen(true);
  };

  const handleEdit = (item) => openModalWithItem("edit", item);
  const handleView = (item) => openModalWithItem("view", item);
  const handleDuplicate = (item) => {
    setModalMode("duplicate");
    setSelectedItem(null);
    setFormData(mapItemToPokForm(item));
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm("Apakah Anda yakin ingin menghapus data POK ini?");
    if (!result.isConfirmed) return;
    try {
      await deletePOK(item.id);
      queryClient.invalidateQueries({ queryKey: ["lookup-pok"] });
      showAlert.success("Data berhasil dihapus");
      fetchData();
    } catch (error) {
      console.error("Gagal menghapus data POK:", error);
      showAlert.error("Gagal menghapus data");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === "create" || modalMode === "duplicate") {
        await createPOK(formData);
        showAlert.success(
          modalMode === "duplicate" ? "Data POK berhasil diduplikat" : "Data berhasil ditambahkan"
        );
      } else {
        await updatePOK(selectedItem.id, formData);
        showAlert.success("Data berhasil diperbarui");
      }
      queryClient.invalidateQueries({ queryKey: ["lookup-pok"] });
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Gagal menyimpan data POK:", error);
      showAlert.error("Gagal menyimpan data: " + (error.response?.data?.message || error.message));
    }
  };

  const excelActions = usePokExcel({ user, search, satuanKerjaList, fetchData });

  return {
    user,
    hasPermission,
    filterSatkerId,
    setFilterSatkerId,
    filterTahun,
    setFilterTahun,
    yearOptions,
    satuanKerjaList,
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    rawResponse,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    handleCreate,
    handleEdit,
    handleView,
    handleDuplicate,
    handleDelete,
    handleSubmit,
    ...excelActions,
  };
};
