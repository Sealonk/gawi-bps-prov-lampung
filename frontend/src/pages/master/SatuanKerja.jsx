import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
  Building2,
  Layers,
  Landmark,
  MapPin
} from 'lucide-react';

import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import AsyncSearchableSelect from '../../components/ui/AsyncSearchableSelect';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { showAlert } from '../../lib/sweetalert';
import useDataTable from '../../hooks/useDataTable';
import { 
  getSatuanKerja, 
  createSatuanKerja, 
  updateSatuanKerja, 
  deleteSatuanKerja, 
  exportSatuanKerja, 
  importSatuanKerja,
  satkerLookupKey
} from '../../services/satuanKerjaService';
import { getPegawaiList } from '../../services/pegawaiService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole, canManageResource } from '../../utils/roleHelper';
import { SUPERADMIN_ROLES, ANY_ADMIN_ROLES } from '../../constants/roles';

const SatuanKerja = () => {
  const { user, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const invalidateAktivitasSatker = () => queryClient.invalidateQueries({
    queryKey: satkerLookupKey,
  });
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterTingkat, setFilterTingkat] = useState('all');
  
  // Dropdown Data
  const [pegawaiList, setPegawaiList] = useState([]);
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [initialKepalaLabel, setInitialKepalaLabel] = useState('');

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
    fetchService: getSatuanKerja,
    filterParams: React.useMemo(() => {
      const params = {};
      if (filterSatkerId) {
        const selectedSatker = satuanKerjaList.find(
          s => String(s.kode) === String(filterSatkerId) || String(s.id) === String(filterSatkerId)
        );
        params.search = selectedSatker?.kode || filterSatkerId;
      }
      if (filterTingkat !== 'all') {
        params.tingkat = filterTingkat;
      }
      return params;
    }, [filterSatkerId, satuanKerjaList, filterTingkat])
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
      key: 'provinsi',
      label: 'Provinsi',
      count: summary.provinsi ?? 0,
      icon: <Landmark size={14} />,
      variant: 'blue',
    },
    {
      key: 'kabupaten_kota',
      label: 'Kabupaten / Kota',
      count: summary.kabupaten_kota ?? 0,
      icon: <MapPin size={14} />,
      variant: 'teal',
    },
  ], [summary, pagination.total]);

  useEffect(() => {
    if (user) {
      if (!checkRole(user, SUPERADMIN_ROLES)) {
        setFilterSatkerId(user.satuan_kerja_kode || '');
      }
    }
  }, [user]);

  // Fetch Satuan Kerja List for Dropdown
  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const satkerRes = await getSatuanKerja({ limit: 10000 });
        let items = [];
        
        if (satkerRes && Array.isArray(satkerRes.data)) {
            items = satkerRes.data;
        } else if (Array.isArray(satkerRes)) {
            items = satkerRes;
        } else if (satkerRes && satkerRes.data && Array.isArray(satkerRes.data.data)) {
            items = satkerRes.data.data;
        }
        
        // Sort by kode ascending
        items.sort((a, b) => {
          const kodeA = a.kode || '';
          const kodeB = b.kode || '';
          return kodeA.localeCompare(kodeB, undefined, { numeric: true });
        });
        
        setSatuanKerjaList(items);
      } catch (error) {
        console.error('Gagal mengambil data dropdown:', error);
      }
    };
    fetchDropdowns();
  }, []);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit', 'view'
  const [formData, setFormData] = useState({ 
    kode: '', 
    nama: '', 
    ibukota: '',
    alamat: '',
    kode_pos: '',
    telepon: '',
    email: '',
    website: '',
    kepala_nip_baru: null,
    status: true
  });

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportColumns, setExportColumns] = useState({
    kode: true,
    nama: true,
    ibukota: true,
    alamat: true,
    kode_pos: true,
    telepon: true,
    email: true,
    website: true,
    nama_kepala: true,
    status: true
  });

  // Fetch Pegawai List (Initial or Search)
  const fetchPegawai = async (searchTerm = '') => {
    try {
      const params = {
        limit: 20, // Limit results for better performance
        search: searchTerm
      };
      
      const result = await getPegawaiList(params);
      
      let items = [];
      if (result && Array.isArray(result.data)) {
          items = result.data;
      } else if (Array.isArray(result)) {
          items = result;
      } else if (result && result.data && Array.isArray(result.data.data)) {
          items = result.data.data;
      }
      
      const options = items.map(p => ({ 
          label: p.nama, 
          value: p.nip_baru 
      }));
      
      if (!searchTerm) {
          setPegawaiList(options);
      }
      
      return options;
    } catch (error) {
      console.error('Gagal mengambil data pegawai:', error);
      return [];
    }
  };

  useEffect(() => {
    fetchPegawai();
  }, []);

  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    worksheet.columns = [
      { header: 'Kode', key: 'Kode', width: 15, style: { numFmt: '@' } },
      { header: 'Nama', key: 'Nama', width: 30, style: { numFmt: '@' } },
      { header: 'Ibukota', key: 'Ibukota', width: 20, style: { numFmt: '@' } },
      { header: 'Alamat', key: 'Alamat', width: 30, style: { numFmt: '@' } },
      { header: 'Kode Pos', key: 'Kode Pos', width: 15, style: { numFmt: '@' } },
      { header: 'Telepon', key: 'Telepon', width: 15, style: { numFmt: '@' } },
      { header: 'Email', key: 'Email', width: 25, style: { numFmt: '@' } },
      { header: 'Website', key: 'Website', width: 25, style: { numFmt: '@' } }
    ];

    worksheet.addRow({
      Kode: '', 
      Nama: '', 
      Ibukota: '', 
      Alamat: '',
      'Kode Pos': '',
      Telepon: '',
      Email: '',
      Website: ''
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_satuan_kerja.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();

    showAlert.success({
      title: 'Download Berhasil',
      description: 'Template berhasil diunduh'
    });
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
      const expectedHeaders = ['Kode', 'Nama', 'Ibukota', 'Alamat', 'Kode Pos', 'Telepon', 'Email', 'Website'];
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
      // Backend yang akan mengurus mapping kode ke ID, validasi data, dll.
      const response = await importSatuanKerja(file);
      void invalidateAktivitasSatker();
      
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
    // Reset input
    e.target.value = null;
  };

  const handleExportData = () => {
    setIsExportModalOpen(true);
  };

  const handleProcessExport = async () => {
    try {
      // Filter keys that are true
      const selectedColumns = Object.keys(exportColumns).filter(key => exportColumns[key]);
      
      const params = {
        columns: selectedColumns
      };

      const response = await exportSatuanKerja(params);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'data_satuan_kerja.xlsx');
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

  const handleAdd = () => {
    setModalMode('add');
    setFormData({ 
      kode: '', 
      nama: '', 
      ibukota: '',
      alamat: '',
      kode_pos: '',
      telepon: '',
      email: '',
      website: '',
      kepala_nip_baru: null,
      status: 1
    });
    setInitialKepalaLabel('');
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setFormData({ 
      ...item,
      kode: item.kode || '',
      nama: item.nama || '',
      ibukota: item.ibukota || '',
      kode_pos: item.kode_pos || '',
      telepon: item.telepon || '',
      email: item.email || '',
      website: item.website || '',
      alamat: item.alamat || '',
      kepala_nip_baru: item.kepala_nip_baru || null,
      status: item.status ? 1 : 0
    });
    setInitialKepalaLabel(item.nama_kepala || '');
    setIsModalOpen(true);
  };

  const handleView = (item) => {
    setModalMode('view');
    setFormData({ 
      ...item,
      kode: item.kode || '',
      nama: item.nama || '',
      ibukota: item.ibukota || '',
      kode_pos: item.kode_pos || '',
      telepon: item.telepon || '',
      email: item.email || '',
      website: item.website || '',
      alamat: item.alamat || '',
      kepala_nip_baru: item.kepala_nip_baru || null,
      status: item.status ? 1 : 0
    });
    setInitialKepalaLabel(item.nama_kepala || '');
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Data satuan kerja ${item.nama} akan dihapus.`
    );

    if (result.isConfirmed) {
      try {
        await deleteSatuanKerja(item.id);
        void invalidateAktivitasSatker();
        showAlert.success({
          title: 'Hapus Berhasil',
          description: 'Data berhasil dihapus'
        });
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
        await createSatuanKerja(formData);
        void invalidateAktivitasSatker();
        showAlert.success('Data berhasil ditambahkan');
      } else if (modalMode === 'edit') {
        await updateSatuanKerja(formData.id, formData);
        void invalidateAktivitasSatker();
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

  const totalPages = pagination.lastPage || 1;

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Building2 size={22} />}
          title="Master Satuan Kerja"
          subtitle="Kelola data satuan kerja di sini."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Satuan Kerja', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterTingkat}
            onChange={(key) => {
              setFilterTingkat(key);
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
            onAdd={hasPermission('master.satuan-kerja.create') ? handleAdd : undefined}
            addButtonLabel="Tambah"
            actionDropdownItems={[
              hasPermission('master.satuan-kerja.import') && {
                key: 'template',
                label: 'Download Template Excel',
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              hasPermission('master.satuan-kerja.import') && {
                key: 'upload',
                label: 'Upload / Import Data Excel',
                icon: <Upload size={16} className="text-blue-600" />,
                isFileUpload: true,
                fileAccept: '.xlsx, .xls',
                onFileChange: handleUploadTemplate,
              },
              hasPermission('master.satuan-kerja.export') && checkRole(user, ANY_ADMIN_ROLES) && {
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
                    onClick={() => handleSort('kode')}
                  >
                    <div className="flex items-center gap-2">
                      Kode
                      <span className="text-gray-400">
                      {sort.key === 'kode' && (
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
                    onClick={() => handleSort('ibukota')}
                  >
                    <div className="flex items-center gap-2">
                      Ibukota
                      <span className="text-gray-400">
                      {sort.key === 'ibukota' && (
                        sort.order === 'asc' ? <ChevronUp size={20} /> : <ChevronDown size={20} />
                      )}
                      </span>
                    </div>
                  </th>
                  <th 
                    className="px-4 py-3 font-semibold tracking-wide cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => handleSort('nama_kepala')}
                  >
                    <div className="flex items-center gap-2">
                      Kepala Satuan Kerja
                      <span className="text-gray-400">
                      {sort.key === 'nama_kepala' && (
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
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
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
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                      Tidak ada data ditemukan
                    </td>
                  </tr>
                ) : (
                  data.map((item, index) => (
                    <tr key={item.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-2 text-gray-500">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.kode}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.ibukota}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.nama_kepala}</td>
                      <td className="px-4 py-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.status 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {item.status ? 'Aktif' : 'Tidak Aktif'}
                        </span>
                      </td>
                      <td className="px-4 py-2 flex items-center justify-center gap-1">
                        <Button
                          intent="view"
                          onClick={() => handleView(item)}
                          title="Detail"
                          aria-label="Detail"
                        >
                          <Info size={18} />
                        </Button>
                        {canManageResource(user, item, hasPermission('master.satuan-kerja.update')) && (
                          <Button
                            intent="edit"
                            onClick={() => handleEdit(item)}
                            title="Edit"
                            aria-label="Edit"
                          >
                            <Pencil size={18} />
                          </Button>
                        )}
                        {canManageResource(user, item, hasPermission('master.satuan-kerja.delete')) && (
                          <Button
                            intent="delete"
                            onClick={() => handleDelete(item)}
                            title="Hapus"
                            aria-label="Hapus"
                          >
                            <Trash2 size={18} />
                          </Button>
                        )}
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

      {/* Add/Edit/View Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${modalMode === 'add' ? 'Tambah' : modalMode === 'edit' ? 'Edit' : 'Detail'} Satuan Kerja`}
        className="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4">
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Kode
                </label>
                <input
                  type="text"
                  value={formData.kode}
                  onChange={(e) => setFormData(prev => ({ ...prev, kode: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                  required
                />
              </div>
              <div className="col-span-8">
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
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Ibukota
                </label>
                <input
                  type="text"
                  value={formData.ibukota}
                  onChange={(e) => setFormData(prev => ({ ...prev, ibukota: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Alamat
              </label>
              <textarea
                value={formData.alamat}
                onChange={(e) => setFormData(prev => ({ ...prev, alamat: e.target.value }))}
                disabled={modalMode === 'view'}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 resize-none text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Kode Pos
                </label>
                <input
                  type="text"
                  value={formData.kode_pos}
                  onChange={(e) => setFormData(prev => ({ ...prev, kode_pos: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Telepon
                </label>
                <input
                  type="text"
                  value={formData.telepon}
                  onChange={(e) => setFormData(prev => ({ ...prev, telepon: e.target.value }))}
                  disabled={modalMode === 'view'}
                  className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Website
              </label>
              <input
                type="url"
                value={formData.website}
                onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                disabled={modalMode === 'view'}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Kepala Satuan Kerja
              </label>
              <AsyncSearchableSelect
                loadOptions={fetchPegawai}
                defaultOptions={pegawaiList}
                value={formData.kepala_nip_baru}
                onChange={(val) => setFormData(prev => ({ ...prev, kepala_nip_baru: val }))}
                placeholder="Pilih Kepala Satker"
                disabled={modalMode === 'view'}
                initialLabel={initialKepalaLabel}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: parseInt(e.target.value) }))}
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
      </Modal>

      {/* Export Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Data Satuan Kerja"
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
      </div>
    </Layout>
  );
};

export default SatuanKerja;
