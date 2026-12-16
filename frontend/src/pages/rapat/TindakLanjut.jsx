import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, Download, Search, FileSpreadsheet } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import {
  getRapatTindakLanjut,
  deleteRapatTindakLanjut,
  updateRapatTindakLanjut,
  getRapatBookings,
  exportRapatTindakLanjut,
} from '../../services/rapatService';
import { lookupPegawai } from '../../services/pegawaiService';
import { getSatuanKerja } from '../../services/satuanKerjaService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { RAPAT_TINDAK_LANJUT_ADMIN_ROLES } from '../../constants/roles';
import useDataTable from '../../hooks/useDataTable';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import RichTextEditor, { RichTextContent } from '../../components/ui/RichTextEditor';

const statusLabels = {
  belum: 'Belum Dikerjakan',
  sedang: 'Sedang Dikerjakan',
  selesai: 'Selesai'
};

const statusColors = {
  belum: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  sedang: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  selesai: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
};

const progressColor = (p) => {
  if (p >= 100) return 'bg-emerald-500';
  if (p > 0) return 'bg-blue-500';
  return 'bg-gray-400';
};

const RapatTindakLanjut = () => {
  const { user } = useAuth();
  const isAdminRapat = useMemo(() => checkRole(user, RAPAT_TINDAK_LANJUT_ADMIN_ROLES), [user]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTahun, setFilterTahun] = useState('');
  const [filterSatuanKerja, setFilterSatuanKerja] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [pegawaiList, setPegawaiList] = useState([]);
  const [rapatList, setRapatList] = useState([]);
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const [exporting, setExporting] = useState(false);

  const [formData, setFormData] = useState({
    uraian: '',
    status: 'belum',
    progress: 0,
    catatan: ''
  });

  const [picModalItem, setPicModalItem] = useState(null);
  const [picFormData, setPicFormData] = useState({
    status: 'sedang',
    progress: 0,
    catatan: ''
  });
  const [picSaving, setPicSaving] = useState(false);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [pegawaiRes, rapatRes, skRes] = await Promise.all([
          lookupPegawai({ per_page: 500 }),
          getRapatBookings({ per_page: 500 }),
          getSatuanKerja({ per_page: 500, active_only: 1 })
        ]);
        setPegawaiList(pegawaiRes.data?.data || pegawaiRes.data || []);
        setRapatList(rapatRes.data?.data || rapatRes.data || []);
        setSatuanKerjaList(skRes.data?.data || skRes.data || []);
      } catch (error) {
        console.error('Failed to fetch options:', error);
      }
    };
    fetchOptions();
  }, []);

  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    fetchData
  } = useDataTable({
    fetchService: getRapatTindakLanjut,
    filterParams: useMemo(() => ({
      status: filterStatus,
      tahun: filterTahun || '',
      satuan_kerja_kode: filterSatuanKerja || ''
    }), [filterStatus, filterTahun, filterSatuanKerja]),
    perPage: 50
  });

  const { yearOptions } = useFilterTahunOptions();

  const groupedRows = useMemo(() => {
    const map = new Map();
    (data || []).forEach(item => {
      const bookingId = String(item.rapat_booking_id || '0');
      const fallbackLabel = String(bookingId + (item.rapat_booking?.nama_kegiatan ? ('_' + item.rapat_booking.nama_kegiatan) : '_unknown'));
      const key = bookingId !== '0' ? bookingId : fallbackLabel;
      if (!map.has(key)) {
        map.set(key, {
          key,
          rapat: item.rapat_booking || null,
          items: []
        });
      }
      map.get(key).items.push(item);
    });
    return Array.from(map.values());
  }, [data]);

  const currentUserNip = user?.nip_baru || user?.pegawai?.nip_baru || null;

  const isPicOf = (item) => {
    if (!item) return false;
    if (!currentUserNip) return false;
    const picNip = item.pic_nip_baru ?? item.penanggung_jawab_nip_baru ?? null;
    return String(picNip || '') === String(currentUserNip);
  };

  const canEditProgressOf = (item) => isPicOf(item);

  const formatWaktuRapat = (rapat) => {
    if (!rapat) return '-';
    const tgl = rapat.tanggal ? new Date(rapat.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
    const mulai = rapat.waktu_mulai ? String(rapat.waktu_mulai).slice(0, 5) : '';
    const selesai = rapat.waktu_selesai ? String(rapat.waktu_selesai).slice(0, 5) : '';
    const waktu = (mulai && selesai) ? `${mulai} - ${selesai}` : '';
    return [tgl, waktu].filter(Boolean).join(', ');
  };

  const formatLokasiRapat = (rapat) => {
    if (!rapat) return '-';
    const ruangan = rapat.rapat_room?.nama_ruangan || rapat.rapat_room?.name || '';
    const jenis = rapat.jenis_rapat ? (rapat.jenis_rapat.charAt(0).toUpperCase() + rapat.jenis_rapat.slice(1)) : '';
    const online = rapat.zoom_link ? ` (Zoom: ${rapat.zoom_link})` : '';
    if (ruangan) return `${jenis ? jenis + ' - ' : ''}${ruangan}${online}`;
    if (jenis) return jenis + online;
    return '-';
  };

  const handleOpenEdit = (item) => {
    if (!canEditProgressOf(item)) return;
    setEditingItem(item);
    setFormData({
      uraian: item.uraian,
      status: item.status,
      progress: item.progress || 0,
      catatan: item.catatan || ''
    });
  };

  const handleSubmit = async () => {
    try {
      if (editingItem) {
        await updateRapatTindakLanjut(editingItem.id, formData);
        showAlert.success('Tindak lanjut berhasil diperbarui');
      }
      setEditingItem(null);
      fetchData();
    } catch {
      showAlert.error('Gagal menyimpan data');
    }
  };

  const handleDelete = async (item) => {
    if (!canEditProgressOf(item)) {
      showAlert.error('Hanya PIC atau admin rapat yang dapat menghapus');
      return;
    }
    const result = await showAlert.confirm(
      'Apakah Anda yakin?',
      `Tindak lanjut "${item.uraian}" akan dihapus.`
    );
    if (result.isConfirmed) {
      try {
        await deleteRapatTindakLanjut(item.id);
        showAlert.success('Data berhasil dihapus');
        fetchData();
      } catch {
        showAlert.error('Gagal menghapus data');
      }
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterTahun) params.tahun = filterTahun;
      if (filterSatuanKerja) params.satuan_kerja_kode = filterSatuanKerja;
      if (filterStatus) params.status = filterStatus;

      const res = await exportRapatTindakLanjut(params);
      const cd = res.headers['content-disposition'] || '';
      let fileName = `tindak-lanjut.xlsx`;
      const match = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) fileName = match[1].replace(/['"]/g, '');
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      showAlert.error(error?.response?.data?.message || 'Gagal mengekspor data');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenPicModal = (item) => {
    if (!canEditProgressOf(item)) {
      showAlert.error('Hanya penanggung jawab atau admin rapat yang dapat menindaklanjuti');
      return;
    }
    setPicModalItem(item);
    setPicFormData({
      status: item.status && item.status !== 'belum' ? item.status : 'sedang',
      progress: item.progress || 0,
      catatan: item.catatan || ''
    });
  };

  const handleClosePicModal = () => {
    if (picSaving) return;
    setPicModalItem(null);
  };

  const handlePicSubmit = async () => {
    if (!picModalItem) return;
    setPicSaving(true);
    try {
      const payload = {
        status: picFormData.status,
        progress: Math.max(0, Math.min(100, parseInt(picFormData.progress) || 0)),
        catatan: picFormData.catatan || ''
      };
      if (payload.status === 'selesai' && payload.progress < 100) {
        payload.progress = 100;
      }
      await updateRapatTindakLanjut(picModalItem.id, payload);
      showAlert.success('Tindak lanjut berhasil diperbarui');
      setPicModalItem(null);
      fetchData();
    } catch {
      showAlert.error('Gagal memperbarui tindak lanjut');
    } finally {
      setPicSaving(false);
    }
  };

  const overallStatusOf = (items) => {
    if (!items || items.length === 0) return 'belum';
    if (items.every(it => it.status === 'selesai')) return 'selesai';
    if (items.some(it => it.status === 'sedang' || it.status === 'selesai')) return 'sedang';
    return 'belum';
  };

  const overallProgressOf = (items) => {
    if (!items || items.length === 0) return 0;
    const total = items.reduce((s, it) => s + (parseInt(it.progress) || 0), 0);
    return Math.round(total / items.length);
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<CheckCircle2 size={22} />}
          title="Tindak Lanjut Rapat"
          subtitle="Daftar tindak lanjut dari hasil rapat. PIC dapat memperbarui status, progres, dan catatan."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '#' },
            { label: 'Tindak Lanjut', to: '/rapat/tindak-lanjut' }
          ]}
        />

        <Card className="p-5 sm:p-6">
          {/* Filter Bar */}
          <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
            <div className="flex flex-col xl:flex-row items-stretch xl:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                    Pencarian
                  </label>
                  <div className="relative">
                    <Search
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      size={16}
                    />
                    <input
                      type="text"
                      placeholder="Cari uraian / nama kegiatan / PIC..."
                      value={search}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="w-full h-10 pl-10 pr-4 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all placeholder:text-gray-400 shadow-2xs text-gray-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                    Tahun
                  </label>
                  <Select
                    value={filterTahun}
                    onChange={(e) => setFilterTahun(e.target.value)}
                    className="w-full h-10 text-sm rounded-xl"
                  >
                    <option value="">Semua Tahun</option>
                    {yearOptions.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                    Satuan Kerja
                  </label>
                  <Select
                    value={filterSatuanKerja}
                    onChange={(e) => setFilterSatuanKerja(e.target.value)}
                    className="w-full h-10 text-sm rounded-xl"
                  >
                    <option value="">Semua Satuan Kerja</option>
                    {satuanKerjaList.map(sk => (
                      <option key={sk.kode} value={sk.kode}>{sk.nama_satuan_kerja || sk.nama || sk.kode}</option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                    Status
                  </label>
                  <Select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full h-10 text-sm rounded-xl"
                  >
                    <option value="">Semua Status</option>
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="shrink-0 pt-1 xl:pt-0">
                <ActionDropdown
                  items={[
                    {
                      key: 'export',
                      label: exporting ? 'Mengekspor Data...' : 'Export Data Excel',
                      icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                      disabled: exporting,
                      onClick: handleExport,
                    },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                  <TableHeaderCell>Kegiatan</TableHeaderCell>
                  <TableHeaderCell>List Tindak Lanjut</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-center w-28">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {groupedRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10 text-gray-500 dark:text-gray-400">
                      {loading ? 'Sedang memuat data...' : 'Tidak ada data'}
                    </TableCell>
                  </TableRow>
                ) : (
                  groupedRows.map((group, gIdx) => {
                    const globalNo = gIdx + 1;
                    const overallStatus = overallStatusOf(group.items);
                    const overallProgress = overallProgressOf(group.items);
                    return (
                      <TableRow key={group.key} className="align-top hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <TableCell className="text-center font-semibold text-gray-700 dark:text-gray-300">
                          {globalNo}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-semibold text-gray-900 dark:text-white leading-tight">
                              {group.rapat?.nama_kegiatan || '-'}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
                              {formatWaktuRapat(group.rapat)}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
                              {formatLokasiRapat(group.rapat)}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <ul className="space-y-3">
                            {group.items.map((item, iIdx) => {
                              const picName = (
                                item.pic?.nama ||
                                item.penanggungJawab?.nama ||
                                item.penanggung_jawab?.nama ||
                                '-'
                              );
                              const canDo = canEditProgressOf(item);
                              return (
                                <li
                                  key={item.id || `${gIdx}-${iIdx}`}
                                  className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 bg-gray-50 dark:bg-gray-800/50"
                                >
                                  <div className="flex flex-col gap-1.5">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="text-sm font-medium text-gray-900 dark:text-white leading-snug flex-1 break-words">
                                        <RichTextContent content={item.uraian} />
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        {canDo && (
                                          <>
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="sm"
                                              className="h-8 px-2 text-xs border-emerald-500 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                                              onClick={() => handleOpenPicModal(item)}
                                              title="Tindak Lanjuti (Saya PIC)"
                                            >
                                              <CheckCircle2 size={14} className="mr-1" />
                                              Tindak Lanjuti
                                            </Button>
                                            <Button
                                              type="button"
                                              intent="edit"
                                              size="sm"
                                              onClick={() => handleOpenEdit(item)}
                                              title="Edit"
                                              className="h-8 w-8 p-0"
                                            >
                                              <span className="material-symbols-outlined text-[16px]">edit</span>
                                            </Button>
                                            <Button
                                              type="button"
                                              intent="delete"
                                              size="sm"
                                              onClick={() => handleDelete(item)}
                                              title="Hapus"
                                              className="h-8 w-8 p-0"
                                            >
                                              <span className="material-symbols-outlined text-[16px]">delete</span>
                                            </Button>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                      <span>PIC: <span className="font-medium text-gray-700 dark:text-gray-300">{picName}</span></span>
                                      {item.deadline && (
                                        <span>Deadline: <span className="font-medium text-gray-700 dark:text-gray-300">
                                          {new Date(item.deadline).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </span></span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium shrink-0 ${statusColors[item.status] || statusColors.belum}`}>
                                        {statusLabels[item.status] || item.status}
                                      </span>
                                      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 min-w-[120px]">
                                        <div
                                          className={`h-1.5 rounded-full ${progressColor(item.progress)}`}
                                          style={{ width: `${item.progress}%` }}
                                        />
                                      </div>
                                      <span className="text-[11px] text-gray-600 dark:text-gray-400 shrink-0">{item.progress}%</span>
                                    </div>
                                    {item.catatan && (
                                      <div className="text-xs text-gray-600 dark:text-gray-400 italic">
                                        "{item.catatan}"
                                      </div>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[overallStatus]}`}>
                                {statusLabels[overallStatus]}
                              </span>
                              <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                                {overallProgress}%
                              </span>
                            </div>
                            <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2 w-full">
                              <div
                                className={`h-2 rounded-full ${progressColor(overallProgress)}`}
                                style={{ width: `${overallProgress}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-gray-500">
                              {group.items.length} item tindak lanjut
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="text-xs text-gray-400">—</span>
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

      {/* Edit Modal (Uraian, Status, Progress, Catatan) */}
      <Modal
        isOpen={!!editingItem}
        onClose={() => setEditingItem(null)}
        title="Edit Tindak Lanjut"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <RichTextEditor
              label="Uraian Tindak Lanjut"
              value={formData.uraian}
              onChange={(val) => setFormData(prev => ({ ...prev, uraian: val }))}
              minHeight="110px"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <Select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Progress ({formData.progress}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={formData.progress}
                onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Catatan</label>
            <textarea
              value={formData.catatan}
              onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setEditingItem(null)}>Batal</Button>
            <Button onClick={handleSubmit}>Simpan</Button>
          </div>
        </div>
      </Modal>

      {/* PIC Update Modal (status, progress, catatan only) */}
      {picModalItem && (
        <Modal
          isOpen={!!picModalItem}
          onClose={handleClosePicModal}
          title="Tindak Lanjuti Hasil Rapat"
          size="md"
        >
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 text-sm space-y-1">
              <div className="font-semibold text-gray-900 dark:text-white break-words">
                <RichTextContent content={picModalItem.uraian} />
              </div>
              <div className="text-xs text-gray-500">
                Rapat: {picModalItem.rapat_booking?.nama_kegiatan || '-'}
              </div>
              <div className="text-xs text-gray-500">
                PIC: {picModalItem.pic?.nama || picModalItem.penanggungJawab?.nama || picModalItem.penanggung_jawab?.nama || '-'}
                {picModalItem.deadline && ` · Deadline: ${new Date(picModalItem.deadline).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}`}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <Select
                value={picFormData.status}
                onChange={(e) => setPicFormData(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value="sedang">Sedang Dikerjakan</option>
                <option value="selesai">Selesai</option>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Persentase Selesai ({picFormData.progress}%) <span className="text-xs text-gray-400 font-normal">(maksimal 100%)</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={picFormData.progress}
                  onChange={(e) => setPicFormData(prev => ({ ...prev, progress: parseInt(e.target.value) }))}
                  className="flex-1"
                />
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={picFormData.progress}
                  onChange={(e) => {
                    const v = parseInt(e.target.value);
                    if (isNaN(v)) return setPicFormData(prev => ({ ...prev, progress: 0 }));
                    setPicFormData(prev => ({ ...prev, progress: Math.max(0, Math.min(100, v)) }));
                  }}
                  className="w-20 text-center"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Catatan</label>
              <textarea
                rows={3}
                value={picFormData.catatan}
                onChange={(e) => setPicFormData(prev => ({ ...prev, catatan: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
                placeholder="Isikan catatan progres..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
              <Button
                variant="secondary"
                onClick={handleClosePicModal}
                disabled={picSaving}
              >
                Batal
              </Button>
              <Button
                onClick={handlePicSubmit}
                disabled={picSaving}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {picSaving ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
};

export default RapatTindakLanjut;
