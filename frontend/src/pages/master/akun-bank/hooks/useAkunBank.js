import { useState, useEffect, useMemo } from 'react';
import useDataTable from '../../../../hooks/useDataTable';
import {
  getBankAccountList,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount
} from '../../../../services/bankAccountService';
import {
  useSatkerLookup,
  usePegawaiLookup,
  useMitraLookup,
  useStakeholderLookup
} from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ADMIN_ROLES, MASTER_PERJADIN_TAMBAH_ONLY_ROLES, SUPERADMIN_ROLES } from '../../../../constants/roles';
import { showAlert } from '../../../../lib/sweetalert';
import { formatErrorMessage } from '../../../../utils/errorHandler';
import { useAkunBankExcel } from './useAkunBankExcel';

const EMPTY_FORM = {
  satuan_kerja_kode: '',
  tipe_pemilik: 'Pegawai',
  nip_baru: '',
  nik_nip: '',
  stakeholder_id: '',
  no_rekening: '',
  nama_rekening: '',
  nama_bank: ''
};

/**
 * Custom Hook untuk mengelola state dan data Master Akun Bank.
 * Operasi impor/ekspor Excel didelegasikan ke useAkunBankExcel.
 */
export const useAkunBank = () => {
  const { user, hasPermission } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterTipePemilik, setFilterTipePemilik] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const canAdminMaster = checkRole(user, ADMIN_ROLES);
  const canTambahOnlyRole = checkRole(user, MASTER_PERJADIN_TAMBAH_ONLY_ROLES);
  const canCreate = hasPermission('master.bank-account.create') || canAdminMaster || canTambahOnlyRole;
  const canUpdate = hasPermission('master.bank-account.update') || canAdminMaster || canTambahOnlyRole;
  const canDelete = hasPermission('master.bank-account.delete') || canAdminMaster || canTambahOnlyRole;
  const canImport = hasPermission('master.bank-account.import') || canAdminMaster;
  const canExport = hasPermission('master.bank-account.export') || canAdminMaster;
  const canView = hasPermission('master.bank-account.view') || canAdminMaster || canTambahOnlyRole;

  const filterParams = useMemo(() => {
    const params = {};
    if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
    if (filterTipePemilik) params.tipe_pemilik = filterTipePemilik;
    if (filterStatus !== '') params.status = filterStatus;
    return params;
  }, [filterSatkerId, filterTipePemilik, filterStatus]);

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
    rawResponse
  } = useDataTable({
    fetchService: getBankAccountList,
    filterParams
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState(EMPTY_FORM);

  const { data: satuanKerjaList } = useSatkerLookup();
  const { options: pegawaiOptions, isLoading: loadingPegawaiList } = usePegawaiLookup({ enabled: isModalOpen });
  const { options: mitraOptions, isLoading: loadingMitraList } = useMitraLookup({ enabled: isModalOpen });
  const { options: stakeholderOptions, isLoading: loadingStakeholderList } = useStakeholderLookup({ enabled: isModalOpen });
  const loadingPegawai = loadingPegawaiList || loadingMitraList || loadingStakeholderList;

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerId(user.satuan_kerja_kode || '');
    }
  }, [user]);

  const openModalWithItem = (mode, item = null) => {
    setModalMode(mode);
    setFormData(
      item
        ? {
            ...item,
            satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode || '',
            tipe_pemilik: item.tipe_pemilik || 'Pegawai',
            nip_baru: item.nip_baru || item.nip || '',
            nik_nip: item.nik_nip || item.nip_baru || '',
            stakeholder_id: item.stakeholder_id ? String(item.stakeholder_id) : (item.stakeholder?.id ? String(item.stakeholder.id) : ''),
            no_rekening: item.no_rekening || '',
            nama_rekening: item.nama_rekening || '',
            nama_bank: item.nama_bank || ''
          }
        : { ...EMPTY_FORM, satuan_kerja_kode: filterSatkerId || '' }
    );
    setIsModalOpen(true);
  };

  const handleAdd = () => openModalWithItem('add');
  const handleEdit = (item) => openModalWithItem('edit', item);
  const handleView = (item) => openModalWithItem('view', item);

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Akun bank untuk NIP/NIK ${item.nik_nip || item.nip_baru || '-'} akan dihapus.`
    );
    if (!result.isConfirmed) return;
    try {
      await deleteBankAccount(item.id);
      showAlert.success('Data berhasil dihapus');
      fetchData();
    } catch (error) {
      console.error('Gagal menghapus akun bank:', error);
      showAlert.error('Gagal menghapus data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const isStakeholder = formData.tipe_pemilik === 'Stakeholder';
      const selectedStakeholder = isStakeholder
        ? (stakeholderOptions || []).find((s) => String(s.id) === String(formData.stakeholder_id))
        : null;

      const payload = {
        satuan_kerja_kode: formData.satuan_kerja_kode,
        tipe_pemilik: formData.tipe_pemilik,
        nik_nip: formData.tipe_pemilik === 'Pegawai'
          ? formData.nip_baru
          : isStakeholder
          ? (selectedStakeholder?.nip || formData.nik_nip || '')
          : formData.nik_nip,
        ...(isStakeholder ? { stakeholder_id: formData.stakeholder_id ? Number(formData.stakeholder_id) : null } : {}),
        no_rekening: formData.no_rekening,
        nama_rekening: formData.nama_rekening,
        nama_bank: formData.nama_bank
      };

      if (modalMode === 'add') {
        await createBankAccount(payload);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateBankAccount(formData.id, payload);
        showAlert.success('Data berhasil diperbarui');
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Gagal menyimpan akun bank:', error);
      showAlert.error(formatErrorMessage(error, 'Gagal menyimpan data akun bank.'));
    }
  };

  const excelActions = useAkunBankExcel(fetchData);

  return {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterTipePemilik,
    setFilterTipePemilik,
    filterStatus,
    setFilterStatus,
    satuanKerjaList,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    rawResponse,
    canCreate,
    canUpdate,
    canDelete,
    canImport,
    canExport,
    canView,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    pegawaiOptions,
    mitraOptions,
    stakeholderOptions,
    loadingPegawai,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
    ...excelActions
  };
};
