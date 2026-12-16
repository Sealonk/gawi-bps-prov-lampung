import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { showAlert } from '../../../../lib/sweetalert';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { PERJADIN_ADMIN_ROLES, PERMOHONAN_PENUGASAN_ROLES, ANY_ADMIN_ROLES } from '../../../../constants/roles';
import useDataTable from '../../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import {
  getPermohonanList,
  deletePermohonan,
  downloadPermohonanTemplate,
  importPermohonan
} from '../../../../services/perjalananDinasService';

export const statusLabels = {
  draft: 'Draft',
  submit: 'Submit',
  approve: 'Approve',
  reject: 'Reject',
  created: 'Finish'
};

/**
 * Custom Hook untuk mengelola data & aksi Permohonan Penugasan.
 */
export const usePermohonan = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterStatus, setFilterStatus] = useState(() => searchParams.get('tab') || searchParams.get('status') || '');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));
  const { yearOptions } = useFilterTahunOptions();
  const [isStatusCatatanOpen, setIsStatusCatatanOpen] = useState(false);
  const [statusCatatanTitle, setStatusCatatanTitle] = useState('');
  const [statusCatatanText, setStatusCatatanText] = useState('');
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedPermohonan, setSelectedPermohonan] = useState(null);

  const filterParams = useMemo(() => ({
    satuan_kerja_kode: filterSatkerId,
    status: filterStatus,
    tahun: filterTahun
  }), [filterSatkerId, filterStatus, filterTahun]);

  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData,
    rawResponse
  } = useDataTable({
    fetchService: getPermohonanList,
    filterParams
  });

  const summary = rawResponse?.data?.summary || rawResponse?.summary || {
    total: 0,
    draft: 0,
    submit: 0,
    approve: 0,
    reject: 0,
    created: 0
  };

  const { data: satuanKerjaOptions } = useSatkerLookup({ enabled: Boolean(user) });

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilterTahun((prev) => {
      const p = String(prev || '').trim();
      if (!p || yearOptions.includes(p)) return p;
      return yearOptions[yearOptions.length - 1];
    });
  }, [yearOptions]);

  useEffect(() => {
    if (!user || checkRole(user, ANY_ADMIN_ROLES)) return;
    const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
    if (userSatkerId) setFilterSatkerId(userSatkerId);
  }, [user]);

  const handleAdd = () => navigate('/penugasan/permohonan/create');
  const handleView = (item) => navigate(`/penugasan/permohonan/view/${item.slug || item.id}`);
  const handleEdit = (item) => navigate(`/penugasan/permohonan/edit/${item.slug || item.id}`);
  const handleVerify = (item) => navigate(`/penugasan/permohonan/verify/${item.slug || item.id}`);

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data permohonan "${item.judul}" akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deletePermohonan(item.slug || item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch (error) {
        console.error('Delete failed:', error);
        showAlert.error('Gagal menghapus data');
      }
    }
  };

  const handleCreateSurat = (item) => {
    navigate(`/penugasan/permohonan/${item.slug || item.id}/create-surat`);
  };

  const handleGoToSuratTugas = (item) => {
    const slug = item.surat_tugas?.slug || item.surat_tugas_slug || item.surat_tugas_id;
    if (slug) {
      navigate(`/penugasan/surat-tugas/view/${slug}`);
    }
  };

  const handleOpenPelaksana = (item) => {
    setSelectedPermohonan(item);
    setIsPelaksanaModalOpen(true);
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await downloadPermohonanTemplate();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Template_Import_Permohonan.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Download template failed:', error);
      showAlert.error('Gagal mengunduh template');
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv';
    input.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      try {
        showAlert.loading('Sedang mengimpor data...');
        const response = await importPermohonan(file);
        showAlert.close();
        showAlert.success(response.message || 'Import berhasil');
        fetchData();
      } catch (error) {
        showAlert.close();
        if (error.response?.data?.errors) {
          const errors = error.response.data.errors;
          showAlert.error(errors.join('\n'));
        } else {
          showAlert.error(error.response?.data?.message || 'Gagal mengimpor data');
        }
      }
    };
    input.click();
  };

  const canEditDeleteSubmit = useCallback((item) => {
    if (!user) return false;
    if (checkRole(user, PERJADIN_ADMIN_ROLES)) return true;
    if (!['draft', 'reject'].includes(item.status)) return false;
    const userNipBaru = user.pegawai?.nip_baru;
    const pembuatNip = item.pembuat?.nip_baru || item.pembuat_nip_baru;
    return !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);
  }, [user]);

  const canCreateSuratFromRow = useCallback((item) => {
    if (!user) return false;
    if (item.status !== 'approve') return false;
    if (checkRole(user, PERJADIN_ADMIN_ROLES)) return true;
    if (!checkRole(user, PERMOHONAN_PENUGASAN_ROLES)) return false;
    const userNipBaru = user.pegawai?.nip_baru;
    const pembuatNip = item.pembuat?.nip_baru || item.pembuat_nip_baru;
    return !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);
  }, [user]);

  const handleOpenStatusCatatan = (item) => {
    const statusText = statusLabels[item.status] || item.status || 'Draft';
    setStatusCatatanTitle(`Catatan ${statusText}`);
    setStatusCatatanText(item.status_catatan || '-');
    setIsStatusCatatanOpen(true);
  };

  return {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterStatus,
    setFilterStatus,
    filterTahun,
    setFilterTahun,
    satuanKerjaOptions,
    yearOptions,
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    summary,
    handleAdd,
    handleView,
    handleEdit,
    handleVerify,
    handleDelete,
    handleCreateSurat,
    handleGoToSuratTugas,
    handleOpenPelaksana,
    handleDownloadTemplate,
    handleImport,
    canEditDeleteSubmit,
    canCreateSuratFromRow,
    handleOpenStatusCatatan,
    isStatusCatatanOpen,
    setIsStatusCatatanOpen,
    statusCatatanTitle,
    statusCatatanText,
    isPelaksanaModalOpen,
    setIsPelaksanaModalOpen,
    selectedPermohonan
  };
};
