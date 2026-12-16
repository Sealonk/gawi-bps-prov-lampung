import { useState, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { showAlert } from '../../../../lib/sweetalert';
import useDataTable from '../../../../hooks/useDataTable';
import {
  getPegawaiList,
  createPegawai,
  updatePegawai,
  deletePegawai
} from '../../../../services/pegawaiService';
import {
  MASTER_LOOKUP_KEYS,
  useSatkerLookup,
  useTimKerjaLookup
} from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ADMIN_ROLES, SUPERADMIN_ROLES } from '../../../../constants/roles';
import { usePegawaiExcel } from './usePegawaiExcel';

const INITIAL_FORM = {
  satuan_kerja_kode: null,
  tim_kerja_id: null,
  nama: '',
  nama_gelar: '',
  jenis_kelamin: 'L',
  nomor_hp: '',
  nip_baru: '',
  nip_lama: '',
  email_bps: '',
  email_personal: '',
  jabatan: '',
  golongan: '',
  pangkat: '',
  status: true
};

/**
 * Custom Hook: usePegawai
 *
 * Mengisolasi state, efek, komunikasi API, dan handler CRUD untuk modul Master Pegawai.
 * Operasi sinkronisasi dan Excel didelegasikan ke usePegawaiExcel.
 */
export const usePegawai = () => {
  const { user, hasPermission } = useAuth();
  const userRoles = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean)
    : [];
  const isAdminRole = checkRole(user, ADMIN_ROLES);
  const isReadOnlyRole =
    !isAdminRole &&
    userRoles.some((r) => {
      const role = String(r);
      return (
        /(^|-)operator(-|$)/.test(role) ||
        role.endsWith('-kepala') ||
        role.endsWith('-supervisor') ||
        role.endsWith('-ppk')
      );
    });

  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterTimId, setFilterTimId] = useState('');

  const {
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    fetchData
  } = useDataTable({
    fetchService: getPegawaiList,
    filterParams: useMemo(() => {
      const params = {};
      if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
      if (filterTimId) params.tim_kerja_id = filterTimId;
      return params;
    }, [filterSatkerId, filterTimId])
  });

  const queryClient = useQueryClient();
  const { data: satuanKerjaList } = useSatkerLookup({ sortByKode: true });
  const { data: timKerjaList } = useTimKerjaLookup();
  const [initialTimKerjaLabel, setInitialTimKerjaLabel] = useState('');
  const [initialSatuanKerjaLabel, setInitialSatuanKerjaLabel] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    if (user && !checkRole(user, SUPERADMIN_ROLES)) {
      setFilterSatkerId(user.satuan_kerja_kode || '');
    }
  }, [user]);

  useEffect(() => {
    setFilterTimId('');
  }, [filterSatkerId]);

  const openModalWithItem = (mode, item) => {
    setModalMode(mode);
    const tim = item.tim_kerja || timKerjaList.find((t) => t.id === item.tim_kerja_id);
    setInitialTimKerjaLabel(tim ? `[${tim.kode}] ${tim.nama}` : '');
    const satker = item.satuan_kerja || satuanKerjaList.find((s) => s.kode === item.satuan_kerja_kode);
    setInitialSatuanKerjaLabel(satker ? satker.nama : '');

    setFormData({
      ...item,
      nama: item.nama || '',
      nama_gelar: item.nama_gelar || '',
      jenis_kelamin: item.jenis_kelamin || 'L',
      nomor_hp: item.nomor_hp || '',
      nip_baru: item.nip_baru || '',
      nip_lama: item.nip_lama || '',
      email_bps: item.email_bps || '',
      email_personal: item.email_personal || '',
      jabatan: item.jabatan || '',
      golongan: item.golongan || '',
      pangkat: item.pangkat || '',
      satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode || null,
      tim_kerja_id: item.tim_kerja_id || item.tim_kerja?.id || null
    });
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    setModalMode('add');
    setFormData(INITIAL_FORM);
    setInitialTimKerjaLabel('');
    setInitialSatuanKerjaLabel('');
    setIsModalOpen(true);
  };

  const handleEdit = (item) => openModalWithItem('edit', item);
  const handleView = (item) => openModalWithItem('view', item);

  const handleDelete = async (item) => {
    const result = await showAlert.confirm('Apakah Anda yakin?', `Data pegawai ${item.nama} akan dihapus.`);
    if (!result.isConfirmed) return;
    try {
      await deletePegawai(item.id);
      queryClient.invalidateQueries({ queryKey: MASTER_LOOKUP_KEYS.pegawai });
      showAlert.success('Data berhasil dihapus');
      fetchData();
    } catch (error) {
      console.error('Gagal menghapus data pegawai:', error);
      showAlert.error('Gagal menghapus data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createPegawai(formData);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updatePegawai(formData.id, formData);
        showAlert.success('Data berhasil diperbarui');
      }
      queryClient.invalidateQueries({ queryKey: MASTER_LOOKUP_KEYS.pegawai });
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Gagal menyimpan data pegawai:', error);
      showAlert.error('Gagal menyimpan data: ' + (error.response?.data?.message || error.message));
    }
  };

  const excelActions = usePegawaiExcel(fetchData);

  return {
    user,
    hasPermission,
    isAdminRole,
    isReadOnlyRole,
    filterSatkerId,
    setFilterSatkerId,
    filterTimId,
    setFilterTimId,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    satuanKerjaList,
    timKerjaList,
    initialTimKerjaLabel,
    initialSatuanKerjaLabel,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
    ...excelActions
  };
};
