import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Download, 
  Upload, 
  Info, 
  Pencil, 
  Trash2, 
  ChevronUp, 
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Search,
  RefreshCw,
  Users,
  CheckCircle2,
  Building2,
  Mail,
  CreditCard,
  Briefcase,
  AlertCircle,
  Loader2,
  XCircle
} from 'lucide-react';

import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import PageLoading from '../../components/ui/PageLoading';
import PageHeader from '../../components/ui/PageHeader';
import AsyncSearchableSelect from '../../components/ui/AsyncSearchableSelect';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { showAlert } from '../../lib/sweetalert';
import useDataTable from '../../hooks/useDataTable';
import { 
  getPegawaiList, 
  createPegawai, 
  updatePegawai, 
  deletePegawai, 
  exportPegawai, 
  importPegawai,
  syncPegawai,
  searchExternalPegawai,
  storeExternalPegawai
} from '../../services/pegawaiService';
import { lookupSatuanKerja } from '../../services/satuanKerjaService';
import { lookupTimKerja } from '../../services/timKerjaService';
import { useAuth } from '../../contexts/AuthContext';
import { canManageResource, checkRole } from '../../utils/roleHelper';
import { ALL_ADMIN_ROLES, SUPERADMIN_ROLES, MASTER_OPERATOR_KEUANGAN_ROLES } from '../../constants/roles';
import SyncPegawaiModal from './pegawai/components/SyncPegawaiModal';

const Pegawai = () => {
  const { user, hasPermission } = useAuth();
  const isAdminRole = checkRole(user, ALL_ADMIN_ROLES);
  const isOperatorKeuangan = !isAdminRole && checkRole(user, MASTER_OPERATOR_KEUANGAN_ROLES);
  const canManageMaster = isAdminRole || isOperatorKeuangan;
  const isReadOnlyRole = !canManageMaster;
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterTimId, setFilterTimId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  // External Search State (Tambah via REST API Data Pegawai BPS)
  const [addTab, setAddTab] = useState('external'); // 'external' | 'manual'
  const [externalSearchType, setExternalSearchType] = useState('auto');
  const [externalSearchQuery, setExternalSearchQuery] = useState('');
  const [externalSearchLoading, setExternalSearchLoading] = useState(false);
  const [externalSearchResults, setExternalSearchResults] = useState([]);
  const [externalSearchError, setExternalSearchError] = useState(null);
  const [hasSearchedExternal, setHasSearchedExternal] = useState(false);
  const [addingExternalNip, setAddingExternalNip] = useState(null);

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
    rawResponse
  } = useDataTable({
    fetchService: getPegawaiList,
    filterParams: React.useMemo(() => {
      const params = {};
      if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
      if (filterTimId) params.tim_kerja_id = filterTimId;
      if (filterStatus !== '') params.status = filterStatus;
      return params;
    }, [filterSatkerId, filterTimId, filterStatus])
  });

  const summary = rawResponse?.summary || {};
  const summaryTabs = React.useMemo(() => [
    {
      key: 'all',
      label: 'Semua',
      count: summary.total ?? pagination.total ?? 0,
      icon: <Users size={14} />,
      variant: 'emerald',
    },
    {
      key: '1',
      label: 'Aktif',
      count: summary.aktif ?? 0,
      icon: <CheckCircle2 size={14} />,
      variant: 'teal',
    },
    ...(isAdminRole
      ? [
          {
            key: '0',
            label: 'Tidak Aktif',
            count: summary.nonaktif ?? summary.tidak_aktif ?? 0,
            icon: <XCircle size={14} />,
            variant: 'rose',
          },
        ]
      : []),
  ], [summary, pagination.total, isAdminRole]);

  // Dropdown Data
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [timKerjaList, setTimKerjaList] = useState([]);
  const [initialTimKerjaLabel, setInitialTimKerjaLabel] = useState('');
  const [initialSatuanKerjaLabel, setInitialSatuanKerjaLabel] = useState('');

  useEffect(() => {
    if (user) {
      if (!checkRole(user, SUPERADMIN_ROLES)) {
        setFilterSatkerId(user.satuan_kerja_kode || '');
      }
    }
  }, [user]);

  // Reset filter tim kerja saat satuan kerja berubah
  useEffect(() => {
    setFilterTimId('');
  }, [filterSatkerId]);

  const fetchSatuanKerjaOptions = async (searchTerm = '') => {
    try {
      const params = {
        per_page: 20,
        search: searchTerm,
        active_only: 1
      };
      
      const result = await lookupSatuanKerja(params);
      
      let items = [];
      if (result && Array.isArray(result.data)) {
          items = result.data;
      } else if (Array.isArray(result)) {
          items = result;
      } else if (result && result.data && Array.isArray(result.data.data)) {
          items = result.data.data;
      }
      
      return items.map(s => ({ 
          label: s.nama, 
          value: s.kode 
      }));
    } catch (error) {
      console.error('Gagal mengambil data satuan kerja:', error);
      return [];
    }
  };

  // Async Tim Kerja Search
  const fetchTimKerjaOptions = async (searchTerm = '') => {
    try {
      const params = {
        per_page: 20,
        search: searchTerm,
        active_only: 1
      };

      if (user?.satuan_kerja_kode) {
        params.satuan_kerja_kode = user.satuan_kerja_kode;
      }

      const result = await lookupTimKerja(params);
      
      let items = [];
      if (result && Array.isArray(result.data)) {
          items = result.data;
      } else if (Array.isArray(result)) {
          items = result;
      } else if (result && result.data && Array.isArray(result.data.data)) {
          items = result.data.data;
      }

      // Filter client-side if needed (in case API doesn't support strict filtering yet)
      if (user?.satuan_kerja_kode) {
          items = items.filter(t => t.satuan_kerja_kode == user.satuan_kerja_kode);
      }
      
      return items.map(t => ({ 
          label: `[${t.kode}] ${t.nama}`, 
          value: t.id 
      }));
    } catch (error) {
      console.error('Gagal mengambil data tim kerja:', error);
      return [];
    }
  };

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit', 'view'
  const [formData, setFormData] = useState({ 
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
    status: 1
  });

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    nama_satuan_kerja: true,
    nama_tim_kerja: true,
    nama: true,
    nama_gelar: true,
    jenis_kelamin: true,
    nomor_hp: true,
    nip_baru: true,
    nip_lama: true,
    email_bps: true,
    email_personal: true,
    jabatan: true,
    golongan: true,
    pangkat: true,
    status: true
  });

  // Fetch Dropdown Lists
  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [satkerRes, timRes] = await Promise.all([
          lookupSatuanKerja({ per_page: 1000, active_only: 1 }),
          lookupTimKerja({ per_page: 1000, active_only: 1 })
        ]);
        
        // Handle Satuan Kerja
        let satkerItems = [];
        if (satkerRes && Array.isArray(satkerRes.data)) {
           satkerItems = satkerRes.data;
        } else if (Array.isArray(satkerRes)) {
           satkerItems = satkerRes;
        } else if (satkerRes && satkerRes.data && Array.isArray(satkerRes.data.data)) {
           satkerItems = satkerRes.data.data;
        }
        
        // Sort by kode ascending
        satkerItems.sort((a, b) => {
          const kodeA = a.kode || '';
          const kodeB = b.kode || '';
          return kodeA.localeCompare(kodeB, undefined, { numeric: true });
        });
        
        setSatuanKerjaList(satkerItems);

        // Handle Tim Kerja
        if (timRes && Array.isArray(timRes.data)) {
           setTimKerjaList(timRes.data);
        } else if (Array.isArray(timRes)) {
           setTimKerjaList(timRes);
        } else if (timRes && timRes.data && Array.isArray(timRes.data.data)) {
           setTimKerjaList(timRes.data.data);
        } else {
           setTimKerjaList([]);
        }

      } catch (error) {
        console.error('Gagal mengambil data dropdown:', error);
      }
    };
    fetchDropdowns();
  }, []);

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    worksheet.columns = [
      { header: 'Kode Satuan Kerja', key: 'Kode Satuan Kerja', width: 20, style: { numFmt: '@' } },
      { header: 'Kode Tim Kerja', key: 'Kode Tim Kerja', width: 20, style: { numFmt: '@' } },
      { header: 'Nama', key: 'Nama', width: 25 },
      { header: 'Nama Gelar', key: 'Nama Gelar', width: 25 },
      { header: 'Jenis Kelamin', key: 'Jenis Kelamin', width: 15 },
      { header: 'Nomor HP', key: 'Nomor HP', width: 15, style: { numFmt: '@' } },
      { header: 'NIP Baru', key: 'NIP Baru', width: 20, style: { numFmt: '@' } },
      { header: 'NIP Lama', key: 'NIP Lama', width: 20, style: { numFmt: '@' } },
      { header: 'Email BPS', key: 'Email BPS', width: 25 },
      { header: 'Email Personal', key: 'Email Personal', width: 25 },
      { header: 'Jabatan', key: 'Jabatan', width: 20 },
      { header: 'Golongan', key: 'Golongan', width: 15 },
      { header: 'Pangkat', key: 'Pangkat', width: 15 }
    ];

    worksheet.addRow({
      'Kode Satuan Kerja': '',
      'Kode Tim Kerja': '',
      'Nama': '',
      'Nama Gelar': '',
      'Jenis Kelamin': 'L',
      'Nomor HP': '',
      'NIP Baru': '', 
      'NIP Lama': '',
      'Email BPS': '',
      'Email Personal': '',
      'Jabatan': '',
      'Golongan': '',
      'Pangkat': ''
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_pegawai.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();

    showAlert.success('Template berhasil diunduh');
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // 1. Cek ekstensi file
    const allowedExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    if (!allowedExtensions.includes(fileExtension)) {
      showAlert.error({
        title: 'Format File Salah',
        description: 'Harap upload file Excel (.xlsx atau .xls)'
      });
      e.target.value = null;
      return;
    }

    try {
      // Show loading
      showAlert.loading('Sedang memproses file...');

      // 2. Baca file menggunakan ExcelJS untuk validasi konten
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await file.arrayBuffer();
      await workbook.xlsx.load(arrayBuffer);
      
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet) {
        throw new Error('File Excel tidak memiliki worksheet');
      }

      // 3. Cek Header
      const expectedHeaders = [
        'Kode Satuan Kerja', 'Kode Tim Kerja', 'Nama', 'Nama Gelar', 
        'Jenis Kelamin', 'Nomor HP', 'NIP Baru', 'NIP Lama', 
        'Email BPS', 'Email Personal', 'Jabatan', 'Golongan', 'Pangkat'
      ];
      const headerRow = worksheet.getRow(1);
      const headers = [];
      
      headerRow.eachCell((cell) => {
        headers.push(cell.value);
      });

      const missingHeaders = expectedHeaders.filter(h => !headers.includes(h));
      if (missingHeaders.length > 0) {
        throw new Error(`Format header tidak sesuai. Header yang hilang: ${missingHeaders.join(', ')}`);
      }

      // 4. Cek apakah ada data (baris > 1)
      if (worksheet.rowCount <= 1) {
        throw new Error('File Excel kosong (tidak ada data)');
      }

      // 5. Jika validasi lolos, kirim file mentah ke backend
      const response = await importPegawai(file);
      showAlert.success({
        title: 'Upload Berhasil',
        description: response.data?.message || 'Data berhasil diupload'
      });
      fetchData();
    } catch (error) {
      console.error('Upload failed:', error);
      showAlert.error({
        title: 'Gagal Upload',
        description: error.response?.data?.message || error.message
      });
    }
    e.target.value = null;
  };

  const handleExportData = () => {
    setIsExportModalOpen(true);
  };

  const handleProcessExport = async () => {
    try {
      // Define specific column order for export
      const columnOrder = [
        'nama_satuan_kerja',
        'nama_tim_kerja', 
        'nama', 
        'nama_gelar', 
        'jenis_kelamin', 
        'nomor_hp', 
        'nip_baru', 
        'nip_lama', 
        'email_bps', 
        'email_personal', 
        'jabatan', 
        'golongan', 
        'pangkat', 
        'status'
      ];
      
      const selectedColumns = columnOrder.filter(key => exportColumns[key]);
      
      const params = {
        columns: selectedColumns
      };

      const response = await exportPegawai(params);
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'data_pegawai.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setIsExportModalOpen(false);
      showAlert.success('Data berhasil diexport');
    } catch (error) {
      console.error('Export failed:', error);
      showAlert.error({
        title: 'Gagal Export',
        description: 'Gagal melakukan export data'
      });
    }
  };

  const runSyncPegawai = async (rows = null, onSuccessReset = null) => {
    setSyncLoading(true);
    showAlert.loading(
      Array.isArray(rows)
        ? `Sedang menyinkronkan ${rows.length} data pegawai ke database...`
        : 'Sedang melakukan sinkronisasi data pegawai dari API Wawai...'
    );
    try {
      const res = await syncPegawai(null, rows);
      showAlert.close();
      if (res?.status === 'success') {
        const { created = 0, updated = 0, skipped = 0, total_source = 0, errors } = res || {};
        let msg = `Sinkronisasi selesai.\nTotal data: ${total_source}\nDitambahkan: ${created}\nDiperbarui: ${updated}\nDilewati: ${skipped}`;
        if (errors && errors.length) {
          msg += `\nError (${errors.length}): ${errors.slice(0, 5).join('; ')}`;
        }
        onSuccessReset?.();
        setSyncModalOpen(false);
        showAlert.success({
          title: 'Sinkronisasi Berhasil',
          description: msg
        });
      } else {
        showAlert.error({
          title: 'Sinkronisasi Gagal',
          description: res?.message || 'Terjadi kesalahan saat sinkronisasi.'
        });
      }
      fetchData();
    } catch (error) {
      showAlert.close();
      console.error('Sync pegawai failed:', error);
      showAlert.error({
        title: 'Sinkronisasi Gagal',
        description: error.response?.data?.message || error.message || 'Terjadi kesalahan saat sinkronisasi.'
      });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSyncPegawai = () => {
    setSyncModalOpen(true);
  };

  const handleAdd = () => {
    setModalMode('add');
    setAddTab('external');
    setExternalSearchQuery('');
    setExternalSearchResults([]);
    setExternalSearchError(null);
    setHasSearchedExternal(false);
    setFormData({ 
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
    });
    setInitialTimKerjaLabel('');
    setInitialSatuanKerjaLabel('');
    setIsModalOpen(true);
  };

  const handleSearchExternal = async (e) => {
    if (e) e.preventDefault();
    const q = externalSearchQuery.trim();
    if (!q) {
      showAlert.error('Harap masukkan Username, Email BPS, NIP Baru, NIP Lama, atau Kode Unit untuk mencari.');
      return;
    }
    setExternalSearchLoading(true);
    setExternalSearchError(null);
    setHasSearchedExternal(true);
    try {
      const res = await searchExternalPegawai(q, externalSearchType);
      const ext = res?.external_data || [];
      setExternalSearchResults(ext);
      if (res?.api_error) {
        setExternalSearchError(res.api_error);
      }
    } catch (err) {
      console.error('Search external pegawai failed:', err);
      setExternalSearchError(err.response?.data?.message || err.message || 'Gagal mencari data ke API BPS.');
      setExternalSearchResults([]);
    } finally {
      setExternalSearchLoading(false);
    }
  };

  const handleAddFromExternal = async (item) => {
    const itemKey = item.nip_baru || item.nip || item.id;
    setAddingExternalNip(itemKey);
    try {
      const payload = {
        nip_baru: item.nip_baru || item.nip,
        nip_lama: item.nip_lama || '',
        nama: item.nama_tanpa_gelar || item.nama,
        nama_gelar: item.nama || item.nama_gelar,
        jenis_kelamin: item.jenis_kelamin || 'L',
        satuan_kerja_kode: item.satker || item.satuan_kerja_kode || '1800',
        nama_satuan_kerja: item.nama_satuan_kerja || item.nama_satker || '',
        jabatan: item.jabatan_terkini || item.nama_jabatan || item.jabatan || '',
        golongan: item.golongan || '',
        pangkat: item.pangkat_tertinggi || item.pangkat || '',
        email_bps: item.email_bps || (item.username ? `${item.username}@bps.go.id` : ''),
        nomor_hp: item.nomor_hp || ''
      };
      const res = await storeExternalPegawai(payload);
      showAlert.success(res?.message || 'Pegawai berhasil ditambahkan ke database!');
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Store external pegawai failed:', err);
      showAlert.error('Gagal menambahkan pegawai: ' + (err.response?.data?.message || err.message));
    } finally {
      setAddingExternalNip(null);
    }
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    const tim = item.tim_kerja || timKerjaList.find(t => t.id === item.tim_kerja_id);
    setInitialTimKerjaLabel(tim ? `[${tim.kode}] ${tim.nama}` : '');
    
    const satker = item.satuan_kerja || satuanKerjaList.find(s => s.kode === item.satuan_kerja_kode);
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

  const handleView = (item) => {
    setModalMode('view');
    const tim = item.tim_kerja || timKerjaList.find(t => t.id === item.tim_kerja_id);
    setInitialTimKerjaLabel(tim ? `[${tim.kode}] ${tim.nama}` : '');

    const satker = item.satuan_kerja || satuanKerjaList.find(s => s.kode === item.satuan_kerja_kode);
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

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data pegawai ${item.nama} akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deletePegawai(item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch (error) {
        console.error('Delete failed:', error);
        showAlert.error('Gagal menghapus data');
      }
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
      
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Submit failed:', error);
      showAlert.error('Gagal menyimpan data: ' + (error.response?.data?.message || error.message));
    }
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Users size={22} />}
          title="Master Pegawai"
          subtitle="Kelola data pegawai di sini."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Pegawai', to: '#' }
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
          filterSatkerId={filterSatkerId}
          onFilterSatkerChange={setFilterSatkerId}
          satuanKerjaList={satuanKerjaList}
          user={user}
          extraFilters={
            <div className="w-full md:w-64">
              <select 
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white text-sm"
                value={filterTimId}
                onChange={(e) => setFilterTimId(e.target.value)}
              >
                <option value="">Semua Tim Kerja</option>
                {timKerjaList
                  .filter(t => !filterSatkerId || t.satuan_kerja_kode == filterSatkerId)
                  .map(t => (
                    <option key={t.id} value={t.id}>[{t.kode}] {t.nama}</option>
                  ))
                }
              </select>
            </div>
          }
          onAdd={canManageMaster ? handleAdd : undefined}
          addButtonLabel="Tambah"
          actionDropdownItems={[
            isAdminRole && {
              key: 'sync',
              label: syncLoading ? 'Sedang Sinkronisasi...' : 'Sinkronisasi Data Pegawai Wawai',
              icon: <RefreshCw size={16} className={syncLoading ? 'animate-spin text-sky-600' : 'text-sky-600'} />,
              onClick: handleSyncPegawai,
              disabled: syncLoading,
            },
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
              fileAccept: '.xlsx, .xls',
              onFileChange: handleUploadTemplate,
            },
            canManageMaster && {
              key: 'export',
              label: 'Export Data Excel',
              icon: <FileSpreadsheet size={16} className="text-amber-600" />,
              onClick: handleExportData,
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
                  onClick={() => handleSort('nip_baru')}
                >
                  <div className="flex items-center gap-2">
                    NIP
                    <span className="text-gray-400">
                    {sort.key === 'nip_baru' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th 
                  className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort('email_bps')}
                >
                  <div className="flex items-center gap-2">
                    Email
                    <span className="text-gray-400">
                    {sort.key === 'email_bps' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th 
                  className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort('nama')}
                >
                  <div className="flex items-center gap-2">
                    Nama
                    <span className="text-gray-400">
                    {sort.key === 'nama' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th 
                  className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort('jabatan')}
                >
                  <div className="flex items-center gap-2">
                    Jabatan
                    <span className="text-gray-400">
                    {sort.key === 'jabatan' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th 
                  className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort('nama_satuan_kerja')}
                >
                  <div className="flex items-center gap-2">
                    Satuan Kerja
                    <span className="text-gray-400">
                    {sort.key === 'nama_satuan_kerja' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th 
                  className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort('nama_tim_kerja')}
                >
                  <div className="flex items-center gap-2">
                    Tim Kerja
                    <span className="text-gray-400">
                    {sort.key === 'nama_tim_kerja' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th 
                  className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort('status')}
                >
                  <div className="flex items-center gap-2">
                    Status
                    <span className="text-gray-400">
                    {sort.key === 'status' && (
                      sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                    )}
                    </span>
                  </div>
                </th>
                <th className="px-4 py-3 font-semibold tracking-wide text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                // Skeleton Loading
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                    <td className="px-4 py-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36"></div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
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
                  <td colSpan="9" className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Search size={32} className="text-gray-300" />
                      <p>Tidak ada data ditemukan</p>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((item, index) => (
                  <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                    <td className="px-4 py-2 font-medium text-gray-900 dark:text-white font-mono text-xs sm:text-sm">{item.nip_baru}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-200">
                        {item.email_bps || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.jabatan || '-'}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                      {item.satuan_kerja?.nama || item.nama_satuan_kerja || satuanKerjaList.find(s => s.kode === item.satuan_kerja_kode)?.nama || '-'}
                    </td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                      {item.tim_kerja?.nama || item.nama_tim_kerja || timKerjaList.find(t => t.id === item.tim_kerja_id)?.nama || '-'}
                    </td>
                    <td className="px-4 py-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        Number(item.status) === 1 || item.status === true
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {Number(item.status) === 1 || item.status === true ? 'Aktif' : 'Tidak Aktif'}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-center gap-2">
                        {hasPermission('master.pegawai.view') && (
                          <Button
                            intent="view"
                            onClick={() => handleView(item)}
                            title="Detail"
                          >
                            <Info size={20} />
                          </Button>
                        )}
                        {canManageMaster && (
                          <Button
                            intent="edit"
                            onClick={() => handleEdit(item)}
                            title="Edit"
                          >
                            <Pencil size={20} />
                          </Button>
                        )}
                        {canManageMaster && (
                          <Button
                            intent="delete"
                            onClick={() => handleDelete(item)}
                            title="Hapus"
                          >
                            <Trash2 size={20} />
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
          totalPages={pagination.lastPage}
          totalItems={pagination.total}
          itemsPerPage={pagination.limit}
          onPageChange={handlePageChange}
        />
        </Card>

      {/* Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${modalMode === 'add' ? 'Tambah' : modalMode === 'edit' ? 'Edit' : 'Detail'} Pegawai`}
        className="max-w-4xl"
      >
        {modalMode === 'add' && (
          <div className="flex border-b border-gray-200 dark:border-gray-700 mb-5">
            <button
              type="button"
              onClick={() => setAddTab('external')}
              className={`pb-3 px-4 text-sm font-medium border-b-2 flex items-center gap-2 transition-colors ${
                addTab === 'external'
                  ? 'border-primary text-primary font-semibold'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Search size={16} />
              Cari dari API Pegawai BPS
            </button>
            <button
              type="button"
              onClick={() => setAddTab('manual')}
              className={`pb-3 px-4 text-sm font-medium border-b-2 flex items-center gap-2 transition-colors ${
                addTab === 'manual'
                  ? 'border-primary text-primary font-semibold'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Plus size={16} />
              Input Manual
            </button>
          </div>
        )}

        {modalMode === 'add' && addTab === 'external' ? (
          <div className="space-y-4">
            <div className="bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-xl p-3 text-xs text-sky-800 dark:text-sky-300">
              <p className="font-semibold mb-1 flex items-center gap-1.5">
                <Info size={14} /> Pencarian REST API Data Pegawai BPS
              </p>
              <p>
                Cari pegawai resmi BPS se-Indonesia melalui REST API Data Pegawai BPS (Keycloak) berdasarkan Username, Email BPS, NIP Lama, NIP Baru (18 digit), atau Kode Unit Organisasi. Saat ditambahkan, sistem otomatis mendaftarkan satuan kerja ke database lokal jika belum ada.
              </p>
            </div>

            <form onSubmit={handleSearchExternal} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="w-full sm:w-44 shrink-0">
                <Select
                  value={externalSearchType}
                  onChange={(e) => setExternalSearchType(e.target.value)}
                  disabled={externalSearchLoading}
                >
                  <option value="auto">Otomatis</option>
                  <option value="username">Username</option>
                  <option value="email">Email BPS</option>
                  <option value="nipbaru">NIP Baru</option>
                  <option value="nip">NIP Lama</option>
                  <option value="unit">Kode Unit</option>
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Input
                  type="text"
                  value={externalSearchQuery}
                  onChange={(e) => setExternalSearchQuery(e.target.value)}
                  placeholder={
                    externalSearchType === 'username'
                      ? 'Contoh: jane.smith'
                      : externalSearchType === 'email'
                        ? 'Contoh: jane.smith@bps.go.id'
                        : externalSearchType === 'nipbaru'
                          ? 'Contoh: 199001012015012001'
                          : externalSearchType === 'nip'
                            ? 'Contoh: 340051234'
                            : externalSearchType === 'unit'
                              ? 'Contoh: 18000 atau 34000'
                              : 'Username, Email BPS, NIP Baru, NIP Lama, atau Kode Unit...'
                  }
                  disabled={externalSearchLoading}
                />
              </div>
              <Button
                type="submit"
                intent="submit"
                disabled={externalSearchLoading || !externalSearchQuery.trim()}
                leftIcon={externalSearchLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                className="shrink-0"
              >
                {externalSearchLoading ? 'Mencari...' : 'Cari Pegawai'}
              </Button>
            </form>

            {/* Error Message */}
            {externalSearchError && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                <span>{externalSearchError}</span>
              </div>
            )}

            {/* Loading Indicator */}
            {externalSearchLoading && (
              <div className="py-12 flex flex-col items-center justify-center text-gray-500 space-y-2">
                <Loader2 size={32} className="animate-spin text-primary" />
                <p className="text-sm">Menghubungi API BPS dan mencari data pegawai...</p>
              </div>
            )}

            {/* Search Results */}
            {!externalSearchLoading && hasSearchedExternal && externalSearchResults.length === 0 && (
              <div className="py-10 text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-xl space-y-3">
                <Search size={36} className="mx-auto text-gray-300" />
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Tidak ada data pegawai yang ditemukan di API BPS
                </p>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  Pastikan NIP atau email yang dimasukkan sudah benar. Jika pegawai merupakan personil baru atau dari luar sistem, Anda dapat memasukkannya secara manual.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddTab('manual')}
                  className="mt-2 text-xs"
                >
                  <Plus size={14} className="mr-1" />
                  Beralih ke Input Manual
                </Button>
              </div>
            )}

            {!externalSearchLoading && externalSearchResults.length > 0 && (
              <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Hasil Pencarian ({externalSearchResults.length} pegawai ditemukan):
                </div>
                {externalSearchResults.map((item, idx) => {
                  const itemKey = item.nip_baru || item.nip || item.id || idx;
                  const isAdding = addingExternalNip === itemKey;
                  const satkerDisplay = item.nama_satker || item.nama_satuan_kerja || `Satker ${item.satker || item.satuan_kerja_kode || '1800'}`;
                  const jabatanDisplay = item.jabatan_terkini || item.nama_jabatan || item.jabatan || 'Pegawai BPS';
                  const pangkatDisplay = item.pangkat_tertinggi || item.golongan || null;

                  return (
                    <div
                      key={itemKey}
                      className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-primary/50 dark:hover:border-primary/50 bg-white dark:bg-gray-800 transition-shadow shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-base text-gray-900 dark:text-white">
                            {item.nama || item.nama_gelar || item.nama_tanpa_gelar}
                          </span>
                          {item.is_existing_in_local ? (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                              <CheckCircle2 size={12} /> Terdaftar di Sistem
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                              Pegawai BPS
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
                          <div className="flex items-center gap-1.5">
                            <CreditCard size={13} className="text-gray-400 shrink-0" />
                            <span>NIP: <strong className="font-mono">{item.nip_baru || item.nip}</strong> {item.nip_lama ? `(${item.nip_lama})` : ''}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Mail size={13} className="text-gray-400 shrink-0" />
                            <span>{item.email_bps || (item.username ? `${item.username}@bps.go.id` : '-')}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Building2 size={13} className="text-gray-400 shrink-0" />
                            <span>{satkerDisplay}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Briefcase size={13} className="text-gray-400 shrink-0" />
                            <span>{jabatanDisplay} {pangkatDisplay ? `• ${pangkatDisplay}` : ''}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-gray-700">
                        {item.is_existing_in_local ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleAddFromExternal(item)}
                            disabled={isAdding}
                            className="text-xs h-9 px-3"
                          >
                            {isAdding ? <Loader2 size={14} className="animate-spin mr-1" /> : <RefreshCw size={14} className="mr-1" />}
                            Perbarui Data
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            intent="primary"
                            onClick={() => handleAddFromExternal(item)}
                            disabled={isAdding}
                            className="text-xs h-9 px-3"
                          >
                            {isAdding ? <Loader2 size={14} className="animate-spin mr-1" /> : <Plus size={14} className="mr-1" />}
                            Tambahkan
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Satuan Kerja <span className="text-red-500">*</span>
                </label>
                <AsyncSearchableSelect
                  loadOptions={async (q) => {
                    const opts = await fetchSatuanKerjaOptions(q);
                    return [
                      ...opts,
                      { label: 'Lainnya (BPS Luar Lampung — Input Kode Satker)', value: '__LAINNYA__' },
                    ];
                  }}
                  defaultOptions={[
                    ...satuanKerjaList.slice(0, 50).map(s => ({ label: `[${s.kode}] ${s.nama}`, value: s.kode })),
                    { label: 'Lainnya (BPS Luar Lampung — Input Kode Satker)', value: '__LAINNYA__' },
                  ]}
                  value={formData.is_custom_satker ? '__LAINNYA__' : formData.satuan_kerja_kode}
                  onChange={(val) => {
                    if (val === '__LAINNYA__') {
                      setFormData(prev => ({
                        ...prev,
                        is_custom_satker: true,
                        satuan_kerja_kode: '',
                        nama_satuan_kerja: '',
                      }));
                    } else {
                      setFormData(prev => ({
                        ...prev,
                        is_custom_satker: false,
                        satuan_kerja_kode: val,
                        nama_satuan_kerja: '',
                      }));
                    }
                  }}
                  placeholder="Pilih Satuan Kerja atau Lainnya..."
                  disabled={modalMode === 'view'}
                  initialLabel={formData.is_custom_satker ? 'Lainnya (BPS Luar Lampung — Input Kode Satker)' : initialSatuanKerjaLabel}
                />
                {formData.is_custom_satker && (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-sky-200 bg-sky-50/50 p-2.5 dark:border-sky-800 dark:bg-sky-950/20">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                        Kode Satker <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.satuan_kerja_kode || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, satuan_kerja_kode: e.target.value.trim() }))}
                        placeholder="Mis. 3100 atau 0000"
                        disabled={modalMode === 'view'}
                        className="w-full h-9 px-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                        Nama Satker (Opsional)
                      </label>
                      <input
                        type="text"
                        value={formData.nama_satuan_kerja || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, nama_satuan_kerja: e.target.value }))}
                        placeholder="Mis. BPS Provinsi DKI Jakarta"
                        disabled={modalMode === 'view'}
                        className="w-full h-9 px-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tim Kerja
                </label>
                <AsyncSearchableSelect
                  loadOptions={fetchTimKerjaOptions}
                  defaultOptions={timKerjaList
                    .filter(t => !user?.satuan_kerja_kode || t.satuan_kerja_kode == user.satuan_kerja_kode)
                    .slice(0, 50)
                    .map(t => ({ label: `[${t.kode}] ${t.nama}`, value: t.id }))}
                  value={formData.tim_kerja_id}
                  onChange={(val) => setFormData(prev => ({ ...prev, tim_kerja_id: val }))}
                  placeholder="Cari Tim Kerja..."
                  disabled={modalMode === 'view'}
                  initialLabel={initialTimKerjaLabel}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nama
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nama Gelar
                </label>
                <input
                  type="text"
                  value={formData.nama_gelar}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama_gelar: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  NIP Baru
                </label>
                <input
                  type="text"
                  value={formData.nip_baru}
                  onChange={(e) => setFormData(prev => ({ ...prev, nip_baru: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  NIP Lama
                </label>
                <input
                  type="text"
                  value={formData.nip_lama}
                  onChange={(e) => setFormData(prev => ({ ...prev, nip_lama: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={formData.jenis_kelamin}
                  onChange={(e) => setFormData(prev => ({ ...prev, jenis_kelamin: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nomor HP
                </label>
                <input
                  type="text"
                  value={formData.nomor_hp}
                  onChange={(e) => setFormData(prev => ({ ...prev, nomor_hp: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email BPS
                </label>
                <input
                  type="email"
                  value={formData.email_bps}
                  onChange={(e) => setFormData(prev => ({ ...prev, email_bps: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email Personal
                </label>
                <input
                  type="email"
                  value={formData.email_personal}
                  onChange={(e) => setFormData(prev => ({ ...prev, email_personal: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  value={formData.jabatan}
                  onChange={(e) => setFormData(prev => ({ ...prev, jabatan: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Golongan
                </label>
                <input
                  type="text"
                  value={formData.golongan}
                  onChange={(e) => setFormData(prev => ({ ...prev, golongan: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Pangkat
                </label>
                <input
                  type="text"
                  value={formData.pangkat}
                  onChange={(e) => setFormData(prev => ({ ...prev, pangkat: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={formData.status ? 1 : 0}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: parseInt(e.target.value) === 1 }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                >
                  <option value={1}>Aktif</option>
                  <option value={0}>Tidak Aktif</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              {modalMode !== 'view' && (
                <Button type="submit" intent="submit">
                  Simpan
                </Button>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Export Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Data Pegawai"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Pilih kolom yang ingin diexport ke dalam file Excel.
          </p>
          
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(exportColumns).map(([key, value]) => (
              <label key={key} className="flex items-center space-x-3 cursor-pointer p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <input
                  type="checkbox"
                  checked={value}
                  onChange={() => setExportColumns(prev => ({ ...prev, [key]: !prev[key] }))}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                  {key.replace(/_/g, ' ')}
                </span>
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={() => setIsExportModalOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleProcessExport} className="flex items-center gap-2">
              <Download size={20} />
              Export
            </Button>
          </div>
        </div>
      </Modal>

      <SyncPegawaiModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        loading={syncLoading}
        onSyncAuto={() => runSyncPegawai(null)}
        onSyncRows={(rows, reset) => runSyncPegawai(rows, reset)}
      />
      </div>
    </Layout>
  );
};

export default Pegawai;
