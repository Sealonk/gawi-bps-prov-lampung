import React, { useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import useDataTable from '../../hooks/useDataTable';
import { 
  Building2, 
  ChevronUp, 
  ChevronDown, 
  Info, 
  Pencil, 
  Trash2, 
  Phone, 
  Mail,
  UserCheck,
  Layers,
  CheckCircle2,
  XCircle,
  Download,
  Upload
} from 'lucide-react';
import { 
  getStakeholderList, 
  createStakeholder, 
  updateStakeholder, 
  deleteStakeholder,
  importStakeholder
} from '../../services/stakeholderService';
import {
  downloadStakeholderTemplate,
  validateStakeholderExcelFile
} from './stakeholder/utils/stakeholderExcel';
import { useAuth } from '../../contexts/AuthContext';
import { showAlert } from '../../lib/sweetalert';
import { checkRole, canManageResource } from '../../utils/roleHelper';
import { MASTER_DATA_MANAGE_ROLES } from '../../constants/roles';

const TINGKAT_DAERAH_MAP = {
  pemprov: { label: 'Pemprov Lampung', badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300' },
  pemkab_pemkot: { label: 'Pemkab / Pemkot', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' },
  instansi_vertikal_lain: { label: 'Instansi Vertikal', badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' },
  akademisi: { label: 'Akademisi / PT', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  lainnya: { label: 'Lainnya', badge: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' },
};

const Stakeholder = () => {
  const { user, hasPermission } = useAuth();
  const canManageMaster = checkRole(user, MASTER_DATA_MANAGE_ROLES);
  const isReadOnlyRole = !canManageMaster;

  const [filterTingkat, setFilterTingkat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Hook Data Table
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
    fetchService: getStakeholderList,
    filterParams: React.useMemo(() => {
      const params = {};
      if (filterTingkat) params.tingkat_daerah = filterTingkat;
      if (filterStatus !== '') params.status = filterStatus;
      return params;
    }, [filterTingkat, filterStatus])
  });

  const summary = rawResponse?.summary || {};
  const summaryTabs = React.useMemo(() => [
    {
      key: 'all',
      label: 'Semua',
      count: summary.total ?? pagination.total ?? 0,
      icon: <Layers size={14} />,
      variant: 'emerald',
    },
    {
      key: '1',
      label: 'Aktif',
      count: summary.aktif ?? 0,
      icon: <CheckCircle2 size={14} />,
      variant: 'teal',
    },
    {
      key: '0',
      label: 'Tidak Aktif',
      count: summary.nonaktif ?? summary.tidak_aktif ?? 0,
      icon: <XCircle size={14} />,
      variant: 'rose',
    },
  ], [summary, pagination.total]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit', 'view'
  const [formData, setFormData] = useState({
    nama: '',
    nama_gelar: '',
    nip: '',
    jenis_kelamin: 'L',
    nama_instansi: '',
    tingkat_daerah: 'pemprov',
    jabatan: '',
    golongan_pangkat: '',
    nomor_hp: '',
    email: '',
    status: 1,
    keterangan: ''
  });

  const handleAdd = () => {
    setModalMode('add');
    setFormData({
      nama: '',
      nama_gelar: '',
      nip: '',
      jenis_kelamin: 'L',
      nama_instansi: '',
      tingkat_daerah: 'pemprov',
      jabatan: '',
      golongan_pangkat: '',
      nomor_hp: '',
      email: '',
      status: 1,
      keterangan: ''
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setFormData({
      id: item.slug || item.id,
      nama: item.nama || '',
      nama_gelar: item.nama_gelar || '',
      nip: item.nip || '',
      jenis_kelamin: item.jenis_kelamin || 'L',
      nama_instansi: item.nama_instansi || '',
      tingkat_daerah: item.tingkat_daerah || 'pemprov',
      jabatan: item.jabatan || '',
      golongan_pangkat: item.golongan_pangkat || '',
      nomor_hp: item.nomor_hp || '',
      email: item.email || '',
      status: item.status ? 1 : 0,
      keterangan: item.keterangan || ''
    });
    setIsModalOpen(true);
  };

  const handleView = (item) => {
    setModalMode('view');
    setFormData({
      id: item.slug || item.id,
      nama: item.nama || '',
      nama_gelar: item.nama_gelar || '',
      nip: item.nip || '',
      jenis_kelamin: item.jenis_kelamin || 'L',
      nama_instansi: item.nama_instansi || '',
      tingkat_daerah: item.tingkat_daerah || 'pemprov',
      jabatan: item.jabatan || '',
      golongan_pangkat: item.golongan_pangkat || '',
      nomor_hp: item.nomor_hp || '',
      email: item.email || '',
      status: item.status ? 1 : 0,
      keterangan: item.keterangan || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data stakeholder ${item.nama} (${item.nama_instansi}) akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deleteStakeholder(item.slug || item.id);
        showAlert.success('Data stakeholder berhasil dihapus');
        fetchData();
      } catch (error) {
        console.error('Delete failed:', error);
        showAlert.error({
          title: 'Gagal Menghapus',
          description: error.response?.data?.message || 'Terjadi kesalahan saat menghapus data'
        });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        await createStakeholder(formData);
        showAlert.success('Data stakeholder berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateStakeholder(formData.id, formData);
        showAlert.success('Data stakeholder berhasil diperbarui');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Submit failed:', error);
      showAlert.error({
        title: 'Gagal Menyimpan',
        description: error.response?.data?.message || error.message
      });
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      await downloadStakeholderTemplate();
      showAlert.success('Template Excel stakeholder berhasil diunduh');
    } catch (error) {
      console.error('Download template failed:', error);
      showAlert.error('Gagal mengunduh template Excel stakeholder');
    }
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      showAlert.loading('Sedang memproses impor data stakeholder...');
      await validateStakeholderExcelFile(file);
      const response = await importStakeholder(file);
      showAlert.success({
        title: 'Import Berhasil',
        description: response?.message || 'Data stakeholder berhasil diimpor',
      });
      fetchData();
    } catch (error) {
      console.error('Import stakeholder failed:', error);
      const backendErrors = error?.response?.data?.errors;
      const detailMessage = Array.isArray(backendErrors) && backendErrors.length > 0
        ? backendErrors.slice(0, 5).join('\n')
        : error?.response?.data?.message || error.message;
      showAlert.error({
        title: 'Gagal Import Data',
        description: detailMessage,
      });
    } finally {
      e.target.value = '';
    }
  };

  const totalPages = pagination.lastPage || 1;

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Building2 size={22} />}
          title="Master Stakeholder & Relasi Daerah"
          subtitle="Kelola data pimpinan, pejabat, dan ASN dinas se-Provinsi Lampung untuk keperluan Rapat, Perjadin, dan Notifikasi Keuangan."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Stakeholder', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterStatus === '' ? 'all' : String(filterStatus)}
            onChange={(key) => {
              setFilterStatus(key === 'all' ? '' : key);
              handlePageChange(1);
            }}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            searchPlaceholder="Cari nama, NIP, instansi, atau no hp..."
            extraFilters={
              <>
                <div className="w-full md:w-52">
                  <Select
                    value={filterTingkat}
                    onChange={(e) => setFilterTingkat(e.target.value)}
                  >
                    <option value="">Semua Tingkat Daerah</option>
                    <option value="pemprov">Pemerintah Provinsi Lampung</option>
                    <option value="pemkab_pemkot">Pemkab / Pemkot</option>
                    <option value="instansi_vertikal_lain">Instansi Vertikal Lain</option>
                    <option value="akademisi">Akademisi / Perguruan Tinggi</option>
                    <option value="lainnya">Lainnya</option>
                  </Select>
                </div>
                <div className="w-full md:w-36">
                  <Select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="">Semua Status</option>
                    <option value="1">Aktif</option>
                    <option value="0">Tidak Aktif</option>
                  </Select>
                </div>
              </>
            }
            onAdd={canManageMaster ? handleAdd : undefined}
            addButtonLabel="Tambah Stakeholder"
            actionDropdownItems={[
              canManageMaster && {
                key: 'template',
                label: 'Download Template Excel',
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              canManageMaster && {
                key: 'upload',
                label: 'Upload / Import Data Excel',
                icon: <Upload size={16} className="text-blue-600" />,
                isFileUpload: true,
                fileAccept: '.xlsx, .xls, .csv',
                onFileChange: handleUploadTemplate,
              },
            ].filter(Boolean)}
          />

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3 font-semibold tracking-wide">No</th>
                  <th 
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('nama')}
                  >
                    <div className="flex items-center gap-2">
                      Nama Lengkap
                      <span className="text-gray-400">
                        {sort.key === 'nama' && (sort.order === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide">NIP ASN</th>
                  <th 
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('nama_instansi')}
                  >
                    <div className="flex items-center gap-2">
                      Instansi / Dinas
                      <span className="text-gray-400">
                        {sort.key === 'nama_instansi' && (sort.order === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide">Kategori Wilayah</th>
                  <th className="px-4 py-3 font-semibold tracking-wide">Jabatan</th>
                  <th className="px-4 py-3 font-semibold tracking-wide">Kontak (WhatsApp / Email)</th>
                  <th 
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-2">
                      Status
                      <span className="text-gray-400">
                        {sort.key === 'status' && (sort.order === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse bg-white dark:bg-gray-800">
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-40"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div></td>
                      <td className="px-4 py-3"><div className="h-8 w-20 bg-gray-200 dark:bg-gray-700 rounded mx-auto"></div></td>
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Building2 size={32} className="text-gray-300" />
                        <p className="font-medium">Tidak ada data stakeholder ditemukan</p>
                        <p className="text-xs text-gray-400">Klik "Tambah Stakeholder" untuk menambahkan data pimpinan atau staf dinas baru.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.map((item, index) => {
                    const tingkatConfig = TINGKAT_DAERAH_MAP[item.tingkat_daerah] || TINGKAT_DAERAH_MAP.lainnya;
                    return (
                      <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                        <td className="px-4 py-3 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-900 dark:text-white">{item.nama}</span>
                            {item.nama_gelar && (
                              <span className="text-xs text-gray-400">{item.nama_gelar}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-600 dark:text-gray-300">
                          {item.nip || '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-800 dark:text-gray-200 font-medium">
                          {item.nama_instansi}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${tingkatConfig.badge}`}>
                            {tingkatConfig.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                          <div className="flex flex-col">
                            <span>{item.jabatan || '-'}</span>
                            {item.golongan_pangkat && (
                              <span className="text-[11px] text-gray-400">{item.golongan_pangkat}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5 text-xs">
                            {item.nomor_hp ? (
                              <div className="flex items-center gap-1 font-mono text-emerald-600 dark:text-emerald-400">
                                <Phone size={12} />
                                <span>{item.nomor_hp}</span>
                              </div>
                            ) : null}
                            {item.email ? (
                              <div className="flex items-center gap-1 text-gray-500">
                                <Mail size={12} />
                                <span className="truncate max-w-[140px]">{item.email}</span>
                              </div>
                            ) : null}
                            {!item.nomor_hp && !item.email && <span className="text-gray-400">-</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            item.status === true
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                          }`}>
                            {item.status === true ? 'Aktif' : 'Tidak Aktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              intent="view"
                              onClick={() => handleView(item)}
                              title="Detail"
                              className="p-1.5"
                            >
                              <Info size={16} />
                            </Button>
                            {canManageMaster && (
                              <Button
                                intent="edit"
                                onClick={() => handleEdit(item)}
                                title="Edit"
                                className="p-1.5"
                              >
                                <Pencil size={16} />
                              </Button>
                            )}
                            {canManageMaster && (
                              <Button
                                intent="delete"
                                onClick={() => handleDelete(item)}
                                title="Hapus"
                                className="p-1.5"
                              >
                                <Trash2 size={16} />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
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

        {/* Modal Form */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={`${modalMode === 'add' ? 'Tambah' : modalMode === 'edit' ? 'Edit' : 'Detail'} Stakeholder Daerah`}
          className="max-w-xl"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nama Lengkap <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Ir. Fahrizal Darminto"
                  value={formData.nama}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                  disabled={modalMode === 'view'}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Gelar / Nama Lengkap Lengkap Gelar
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: M.A., Ph.D."
                  value={formData.nama_gelar}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama_gelar: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  NIP ASN (Bila Ada)
                </label>
                <Input
                  type="text"
                  placeholder="19xxxxxxxxxxxxxxxx"
                  value={formData.nip}
                  onChange={(e) => setFormData(prev => ({ ...prev, nip: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nama Instansi / Dinas <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Bappeda Provinsi Lampung"
                  value={formData.nama_instansi}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama_instansi: e.target.value }))}
                  disabled={modalMode === 'view'}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tingkat Daerah / Kategori
                </label>
                <Select
                  value={formData.tingkat_daerah}
                  onChange={(e) => setFormData(prev => ({ ...prev, tingkat_daerah: e.target.value }))}
                  disabled={modalMode === 'view'}
                >
                  <option value="pemprov">Pemerintah Provinsi Lampung</option>
                  <option value="pemkab_pemkot">Pemkab / Pemkot</option>
                  <option value="instansi_vertikal_lain">Instansi Vertikal Lain</option>
                  <option value="akademisi">Akademisi / Perguruan Tinggi</option>
                  <option value="lainnya">Lainnya</option>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Jabatan
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Kepala Badan / Pranata Komputer"
                  value={formData.jabatan}
                  onChange={(e) => setFormData(prev => ({ ...prev, jabatan: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Pangkat / Golongan
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Pembina Utama (IV/e)"
                  value={formData.golongan_pangkat}
                  onChange={(e) => setFormData(prev => ({ ...prev, golongan_pangkat: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  No. WhatsApp / HP (Untuk Notifikasi)
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: 081234567890"
                  value={formData.nomor_hp}
                  onChange={(e) => setFormData(prev => ({ ...prev, nomor_hp: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  placeholder="email@dinas.go.id"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <Select
                  value={formData.status ? 1 : 0}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: parseInt(e.target.value) === 1 }))}
                  disabled={modalMode === 'view'}
                >
                  <option value={1}>Aktif</option>
                  <option value={0}>Tidak Aktif</option>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Jenis Kelamin
                </label>
                <Select
                  value={formData.jenis_kelamin}
                  onChange={(e) => setFormData(prev => ({ ...prev, jenis_kelamin: e.target.value }))}
                  disabled={modalMode === 'view'}
                >
                  <option value="L">Laki-Laki</option>
                  <option value="P">Perempuan</option>
                </Select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Catatan / Keterangan
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Informasi tambahan terkait stakeholder..."
                  value={formData.keterangan}
                  onChange={(e) => setFormData(prev => ({ ...prev, keterangan: e.target.value }))}
                  disabled={modalMode === 'view'}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              {modalMode !== 'view' && (
                <Button type="submit" intent="submit">
                  Simpan Data
                </Button>
              )}
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  );
};

export default Stakeholder;
