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
  FileSpreadsheet,
  UserCheck,
  ArrowRightLeft,
  Layers,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  UserMinus
} from 'lucide-react';

import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import SearchableSelect from '../../components/ui/SearchableSelect';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { showAlert } from '../../lib/sweetalert';
import useDataTable from '../../hooks/useDataTable';
import { 
  getMitraList, 
  createMitra, 
  updateMitra, 
  deleteMitra, 
  exportMitra, 
  importMitra,
  moveMitraToStakeholder
} from '../../services/mitraService';
import MoveToStakeholderModal from './mitra/components/MoveToStakeholderModal';
import { lookupSatuanKerja } from '../../services/satuanKerjaService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole, canManageResource } from '../../utils/roleHelper';
import { ALL_ADMIN_ROLES, SUPERADMIN_ROLES, MASTER_OPERATOR_KEUANGAN_ROLES } from '../../constants/roles';

const Mitra = () => {
  const { user, hasPermission } = useAuth();
  const isAdminRole = checkRole(user, ALL_ADMIN_ROLES);
  const isOperatorKeuangan = !isAdminRole && checkRole(user, MASTER_OPERATOR_KEUANGAN_ROLES);
  const canManageMaster = isAdminRole || isOperatorKeuangan;
  const isReadOnlyRole = !canManageMaster;
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterKategori, setFilterKategori] = useState('');
  const [filterTahun, setFilterTahun] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [moveTarget, setMoveTarget] = useState(null);
  const [movingStakeholder, setMovingStakeholder] = useState(false);

  const handleMoveToStakeholder = async (payload) => {
    if (!moveTarget) return;
    setMovingStakeholder(true);
    try {
      const res = await moveMitraToStakeholder(moveTarget.id, payload);
      showAlert.success(res?.message || 'Mitra berhasil dipindahkan ke Stakeholder.');
      setMoveTarget(null);
      fetchData();
    } catch (error) {
      showAlert.error(error?.response?.data?.message || 'Gagal memindahkan mitra ke Stakeholder.');
    } finally {
      setMovingStakeholder(false);
    }
  };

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
    fetchService: getMitraList,
    filterParams: React.useMemo(() => {
      const params = {};
      if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
      if (filterKategori) params.kategori_mitra = filterKategori;
      if (filterTahun) params.tahun = filterTahun;
      if (filterStatus !== '') params.status = filterStatus;
      return params;
    }, [filterSatkerId, filterKategori, filterTahun, filterStatus])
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
    {
      key: 'kepka',
      label: 'Kepka',
      count: summary.kepka ?? 0,
      icon: <BadgeCheck size={14} />,
      variant: 'blue',
    },
    {
      key: 'non_kepka',
      label: 'Non-Kepka',
      count: summary.non_kepka ?? 0,
      icon: <UserMinus size={14} />,
      variant: 'amber',
    },
  ], [summary, pagination.total]);

  const activePillKey =
    filterStatus === '1'
      ? '1'
      : filterStatus === '0'
      ? '0'
      : filterKategori === 'kepka'
      ? 'kepka'
      : filterKategori === 'non_kepka'
      ? 'non_kepka'
      : 'all';

  const handlePillChange = (key) => {
    if (key === 'all') {
      setFilterStatus('');
      setFilterKategori('');
    } else if (key === '1' || key === '0') {
      setFilterStatus(key);
      setFilterKategori('');
    } else if (key === 'kepka' || key === 'non_kepka') {
      setFilterKategori(key);
      setFilterStatus('');
    }
    handlePageChange(1);
  };

  // Dropdown Data
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);

  useEffect(() => {
    if (user) {
      if (!checkRole(user, SUPERADMIN_ROLES)) {
        setFilterSatkerId(user.satuan_kerja_kode || '');
      }
    }
  }, [user]);


  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit', 'view'
  const [formData, setFormData] = useState({ 
    satuan_kerja_kode: null,
    nama: '',
    nik_nip: '',
    nomor_hp: '',
    jabatan: '',
    kategori_mitra: 'kepka',
    tahun: new Date().getFullYear(),
    status: 1
  });

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    nama_satuan_kerja: true,
    nama: true,
    nik_nip: true,
    nomor_hp: true,
    jabatan: true,
    kategori_mitra: true,
    tahun: true,
    status: true
  });

  // Fetch Dropdowns
  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [satkerRes] = await Promise.all([
          lookupSatuanKerja({ per_page: 1000, active_only: 1 })
        ]);

        // Robust handling for Satuan Kerja response
        if (satkerRes && Array.isArray(satkerRes.data)) {
           setSatuanKerjaList(satkerRes.data);
        } else if (Array.isArray(satkerRes)) {
           setSatuanKerjaList(satkerRes);
        } else if (satkerRes && satkerRes.data && Array.isArray(satkerRes.data.data)) {
           setSatuanKerjaList(satkerRes.data.data);
        } else {
           setSatuanKerjaList([]);
        }
      } catch (error) {
        console.error('Failed to fetch dropdowns:', error);
        setSatuanKerjaList([]);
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
      { header: 'Nama', key: 'Nama', width: 30 },
      { header: 'NIK/NIP', key: 'NIK/NIP', width: 20, style: { numFmt: '@' } },
      { header: 'Jabatan', key: 'Jabatan', width: 20 }
    ];

    worksheet.addRow({
      'Kode Satuan Kerja': '',
      'Nama': '',
      'NIK/NIP': '',
      'Jabatan': ''
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_mitra.xlsx');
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
      const expectedHeaders = ['Kode Satuan Kerja', 'Nama', 'NIK/NIP', 'Jabatan'];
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
      const response = await importMitra(file);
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
        'nama', 
        'nik_nip', 
        'jabatan', 
        'status'
      ];

      const selectedColumns = columnOrder.filter(key => exportColumns[key]);
      
      const params = {
        columns: selectedColumns
      };

      const response = await exportMitra(params);
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'data_mitra.xlsx');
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

  const totalPages = pagination.lastPage || 1;

  const handleAdd = () => {
    setModalMode('add');
    setFormData({ 
      satuan_kerja_kode: filterSatkerId || null,
      nama: '',
      nik_nip: '',
      nomor_hp: '',
      jabatan: '',
      kategori_mitra: 'kepka',
      tahun: new Date().getFullYear(),
      status: 1
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setFormData({ 
      ...item,
      nik_nip: item.nik_nip || item.nik || '',
      nomor_hp: item.nomor_hp || '',
      satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode || null,
      jabatan: item.jabatan || '',
      kategori_mitra: item.kategori_mitra || 'kepka',
      tahun: item.tahun || new Date().getFullYear(),
      status: item.status ? 1 : 0
    });
    setIsModalOpen(true);
  };

  const handleView = (item) => {
    setModalMode('view');
    setFormData({ 
      ...item,
      nik_nip: item.nik_nip || item.nik || '',
      nomor_hp: item.nomor_hp || '',
      satuan_kerja_kode: item.satuan_kerja_kode || item.satuan_kerja?.kode || null,
      jabatan: item.jabatan || '',
      kategori_mitra: item.kategori_mitra || 'kepka',
      tahun: item.tahun || new Date().getFullYear(),
      status: item.status ? 1 : 0
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data mitra ${item.nama} akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deleteMitra(item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch (error) {
        console.error('Delete failed:', error);
        showAlert.error({
          title: 'Gagal Menghapus',
          description: 'Gagal menghapus data'
        });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (modalMode === 'add') {
        await createMitra(formData);
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateMitra(formData.id, formData);
        showAlert.success('Data berhasil diperbarui');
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

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<UserCheck size={22} />}
          title="Master Mitra"
          subtitle="Kelola data mitra statistik di sini."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Mitra', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={activePillKey}
            onChange={handlePillChange}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList}
            user={user}
            extraFilters={
              <>
                <div className="w-full md:w-44">
                  <Select
                    value={filterKategori}
                    onChange={(e) => setFilterKategori(e.target.value)}
                  >
                    <option value="">Semua Kategori</option>
                    <option value="kepka">Mitra Kepka</option>
                    <option value="non_kepka">Mitra Non-Kepka</option>
                  </Select>
                </div>
                <div className="w-full md:w-36">
                  <Select
                    value={filterTahun}
                    onChange={(e) => setFilterTahun(e.target.value)}
                  >
                    <option value="">Semua Tahun</option>
                    {[2027, 2026, 2025, 2024, 2023, 2022].map(y => (
                      <option key={y} value={y}>Tahun {y}</option>
                    ))}
                  </Select>
                </div>
              </>
            }
            onAdd={canManageMaster ? handleAdd : undefined}
            addButtonLabel="Tambah"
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
                  <th className="px-4 py-3 font-semibold tracking-wide">Satuan Kerja</th>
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
                    onClick={() => handleSort('nik_nip')}
                  >
                    <div className="flex items-center gap-2">
                      NIK/NIP
                      <span className="text-gray-400">
                      {sort.key === 'nik_nip' && (
                        sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                      )}
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-semibold tracking-wide">No. WhatsApp</th>
                  <th className="px-4 py-3 font-semibold tracking-wide">Jabatan</th>
                  <th 
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('kategori_mitra')}
                  >
                    <div className="flex items-center gap-2">
                      Kategori
                      <span className="text-gray-400">
                      {sort.key === 'kategori_mitra' && (
                        sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                      )}
                      </span>
                    </div>
                  </th>
                  <th 
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('tahun')}
                  >
                    <div className="flex items-center gap-2">
                      Tahun
                      <span className="text-gray-400">
                      {sort.key === 'tahun' && (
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
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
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
                    <td colSpan="10" className="px-6 py-12 text-center text-gray-500">
                      Tidak ada data ditemukan
                    </td>
                  </tr>
                ) : (
                  data.map((item, index) => (
                    <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.satuan_kerja?.nama || item.nama_satuan_kerja || '-'}</td>
                      <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.nama}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300 font-mono text-xs">{item.nik_nip || item.nik || '-'}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300 text-xs font-mono">{item.nomor_hp || '-'}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.jabatan || '-'}</td>
                      <td className="px-4 py-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          item.kategori_mitra === 'non_kepka'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                        }`}>
                          {item.kategori_mitra === 'non_kepka' ? 'Non-Kepka' : 'Kepka'}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300 text-xs font-medium">
                        {item.tahun || '-'}
                      </td>
                      <td className="px-4 py-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.status === true
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {item.status === true ? 'Aktif' : 'Tidak Aktif'}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            intent="view"
                            onClick={() => handleView(item)}
                            title="Detail"
                          >
                            <Info size={18} />
                          </Button>
                          {canManageMaster && (
                            <Button
                              intent="edit"
                              onClick={() => handleEdit(item)}
                              title="Edit"
                            >
                              <Pencil size={18} />
                            </Button>
                          )}
                          {isAdminRole && (
                            <Button
                              intent="neutral"
                              onClick={() => setMoveTarget(item)}
                              title="Pindahkan ke Stakeholder"
                              className="text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-900/30"
                            >
                              <ArrowRightLeft size={17} />
                            </Button>
                          )}
                          {canManageMaster && (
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
        title={`${modalMode === 'add' ? 'Tambah' : modalMode === 'edit' ? 'Edit' : 'Detail'} Mitra`}
        className="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Satuan Kerja
              </label>
              <SearchableSelect
                options={(Array.isArray(satuanKerjaList) ? satuanKerjaList : []).map(s => ({ label: s.nama, value: s.kode }))}
                value={formData.satuan_kerja_kode}
                onChange={(val) => setFormData(prev => ({ ...prev, satuan_kerja_kode: val }))}
                placeholder="Pilih Satuan Kerja"
                disabled={modalMode === 'view'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nama Lengkap
              </label>
              <Input
                type="text"
                value={formData.nama}
                onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                disabled={modalMode === 'view'}
                className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                NIK/NIP
              </label>
              <Input
                type="text"
                value={formData.nik_nip}
                onChange={(e) => setFormData(prev => ({ ...prev, nik_nip: e.target.value }))}
                disabled={modalMode === 'view'}
                className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                No. WhatsApp / HP
              </label>
              <Input
                type="text"
                placeholder="Contoh: 081234567890"
                value={formData.nomor_hp || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, nomor_hp: e.target.value }))}
                disabled={modalMode === 'view'}
                className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Jabatan / Peran
              </label>
              <Input
                type="text"
                placeholder="Contoh: Petugas Pencacah Lapangan"
                value={formData.jabatan}
                onChange={(e) => setFormData(prev => ({ ...prev, jabatan: e.target.value }))}
                disabled={modalMode === 'view'}
                className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Kategori Mitra
                </label>
                <Select
                  value={formData.kategori_mitra || 'kepka'}
                  onChange={(e) => setFormData(prev => ({ ...prev, kategori_mitra: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
                >
                  <option value="kepka">Mitra Kepka</option>
                  <option value="non_kepka">Mitra Non-Kepka</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tahun Aktif
                </label>
                <Input
                  type="number"
                  min={2000}
                  max={2100}
                  value={formData.tahun || new Date().getFullYear()}
                  onChange={(e) => setFormData(prev => ({ ...prev, tahun: parseInt(e.target.value) || new Date().getFullYear() }))}
                  disabled={modalMode === 'view'}
                  className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <Select
                value={formData.status ? 1 : 0}
                onChange={(e) => setFormData(prev => ({ ...prev, status: parseInt(e.target.value) === 1 }))}
                disabled={modalMode === 'view'}
                className="disabled:bg-gray-100 dark:disabled:bg-gray-800"
              >
                <option value={1}>Aktif</option>
                <option value={0}>Tidak Aktif</option>
              </Select>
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
      </Modal>

      {/* Export Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Data Mitra"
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

      <MoveToStakeholderModal
        isOpen={!!moveTarget}
        onClose={() => setMoveTarget(null)}
        mitra={moveTarget}
        submitting={movingStakeholder}
        onSubmit={handleMoveToStakeholder}
      />
      </div>
    </Layout>
  );
};

export default Mitra;
