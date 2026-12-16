import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { informasiAktifKey } from '../../services/informasiService';
import api from '../../lib/axios';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import ActionDropdown from '../../components/ui/ActionDropdown';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import RichTextEditor, { RichTextContent } from '../../components/ui/RichTextEditor';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES } from '../../constants/roles';
import { showAlert } from '../../lib/sweetalert';
import { Plus, Pencil, Trash2, Info, Eye, EyeOff, Tag, Clock, X, Check, XCircle, Send, Globe, RefreshCw, Search, Layers, FileText, CheckCircle2, Archive } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', color: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' },
  { value: 'pending', label: 'Menunggu Persetujuan', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  { value: 'approved', label: 'Disetujui', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  { value: 'published', label: 'Dipublikasikan', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  { value: 'rejected', label: 'Ditolak', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  { value: 'archived', label: 'Diarsipkan', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
];

const KATEGORI_OPTIONS = [
  'Pengumuman',
  'Pemberitahuan',
  'Informasi Umum',
  'Event',
  'Kebijakan',
  'Lainnya',
];

const getStatusBadge = (status) => {
  const opt = STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${opt.color}`}>
      {opt.label}
    </span>
  );
};

const TagInput = ({ tags, onChange }) => {
  const [inputValue, setInputValue] = useState('');

  const addTag = () => {
    const val = inputValue.trim();
    if (val && !tags.includes(val)) {
      onChange([...tags, val]);
    }
    setInputValue('');
  };

  const removeTag = (tagToRemove) => {
    onChange(tags.filter(t => t !== tagToRemove));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ketik tag lalu Enter..."
          className="flex-1"
        />
        <Button type="button" variant="outline" onClick={addTag} disabled={!inputValue.trim()}>
          <Plus size={16} />
        </Button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
            >
              <Tag size={12} />
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="ml-0.5 hover:text-red-500 transition-colors"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

const Informasi = () => {
  const queryClient = useQueryClient();
  const invalidateAktif = () => queryClient.invalidateQueries({ queryKey: informasiAktifKey });
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, lastPage: 1, total: 0, limit: 15 });
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterKategori, setFilterKategori] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [detailItem, setDetailItem] = useState(null);
  const [modalMode, setModalMode] = useState('add');
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    judul: '',
    kategori: '',
    isi_berita: '',
    cloud_tags: [],
    pembuat_berita: '',
    is_tampil: false,
    status: 'draft',
    tampil_dari: '',
    tampil_sampai: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Role checks
  const roleNames = Array.isArray(user?.roles)
    ? user.roles.map(r => (typeof r === 'string' ? r : r.name))
    : [];

  const isInformasiSuperAdmin = roleNames.includes(ROLES.INFORMASI_SUPERADMIN);
  const isInformasiAdmin = roleNames.includes(ROLES.INFORMASI_ADMIN);
  const isInformasiOperator = roleNames.includes(ROLES.INFORMASI_OPERATOR);
  const isGeneralSuperAdmin = roleNames.some(r => typeof r === 'string' && r.endsWith(ROLES.SUPERADMIN));
  const isGeneralAdmin = roleNames.some(r => typeof r === 'string' && r.endsWith(`-${ROLES.ADMIN}`)) && !isGeneralSuperAdmin;

  // Admin = can approve/reject/publish/delete
  const isAdmin = isInformasiSuperAdmin || isInformasiAdmin || isGeneralSuperAdmin || isGeneralAdmin;
  // Operator = can only create/edit own draft/rejected
  const isOperator = isInformasiOperator && !isAdmin;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (page = 1, overrides = {}) => {
    setLoading(true);
    try {
      const activeSearch = overrides.search !== undefined ? overrides.search : search;
      const activeStatus = overrides.status !== undefined ? overrides.status : filterStatus;
      const activeKategori = overrides.kategori !== undefined ? overrides.kategori : filterKategori;

      const params = { page, per_page: pagination.limit };
      if (activeSearch) params.search = activeSearch;
      if (activeStatus) params.status = activeStatus;
      if (activeKategori) params.kategori = activeKategori;

      const response = await api.get('/master/informasi', { params });
      const result = response.data;
      setData(result.data.data || []);
      setSummary(result.summary || result.data?.summary || null);
      setPagination({
        page: result.data.current_page || 1,
        lastPage: result.data.last_page || 1,
        total: result.data.total || 0,
        limit: result.data.per_page || 15,
      });
    } catch (error) {
      console.error('Failed to fetch informasi', error);
      if (error.response?.status === 403) {
        showAlert.error('Anda tidak memiliki akses ke fitur Informasi');
      }
    } finally {
      setLoading(false);
    }
  };

  /** Sinkronisasi perubahan pill status dengan filter dan reset ke halaman 1 */
  const handleStatusPillChange = (key) => {
    const nextStatus = key === 'all' ? '' : key;
    setFilterStatus(nextStatus);
    fetchData(1, { status: nextStatus });
  };

  const handleAdd = () => {
    setModalMode('add');
    setEditingId(null);
    setFormData({
      judul: '',
      kategori: '',
      isi_berita: '',
      cloud_tags: [],
      pembuat_berita: user?.name || user?.pegawai?.nama || '',
      is_tampil: false,
      status: 'draft',
      tampil_dari: '',
      tampil_sampai: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setEditingId(item.id);
    setFormData({
      judul: item.judul || '',
      kategori: item.kategori || '',
      isi_berita: item.isi_berita || '',
      cloud_tags: Array.isArray(item.cloud_tags) ? item.cloud_tags : [],
      pembuat_berita: item.pembuat_berita || '',
      is_tampil: !!item.is_tampil,
      status: item.status || 'draft',
      tampil_dari: item.tampil_dari ? item.tampil_dari.slice(0, 16) : '',
      tampil_sampai: item.tampil_sampai ? item.tampil_sampai.slice(0, 16) : '',
    });
    setIsModalOpen(true);
  };

  const handleDetail = (item) => {
    setDetailItem(item);
    setIsDetailModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Informasi',
      `Apakah Anda yakin ingin menghapus informasi "${item.judul}"?`,
      'Ya, Hapus'
    );
    if (!result.isConfirmed) return;

    try {
      await api.delete(`/master/informasi/${item.id}`);
      void invalidateAktif();
      showAlert.success('Informasi berhasil dihapus');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menghapus informasi');
    }
  };

  const handleSubmit = async () => {
    if (!formData.judul || !formData.isi_berita) {
      showAlert.error('Judul dan Isi Berita wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        tampil_dari: formData.tampil_dari || null,
        tampil_sampai: formData.tampil_sampai || null,
      };

      if (modalMode === 'add') {
        await api.post('/master/informasi', payload);
        void invalidateAktif();
        showAlert.success('Informasi berhasil ditambahkan');
      } else {
        await api.put(`/master/informasi/${editingId}`, payload);
        void invalidateAktif();
        showAlert.success('Informasi berhasil diperbarui');
      }

      setIsModalOpen(false);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menyimpan informasi');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Approval workflow actions ---
  const handleSubmitForApproval = async (item) => {
    const result = await showAlert.confirm(
      'Ajukan Persetujuan',
      `Ajukan informasi "${item.judul}" untuk persetujuan admin?`,
      'Ya, Ajukan'
    );
    if (!result.isConfirmed) return;

    try {
      await api.post(`/master/informasi/${item.id}/submit`);
      void invalidateAktif();
      showAlert.success('Informasi berhasil diajukan untuk persetujuan');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal mengajukan informasi');
    }
  };

  const handleApprove = async (item, publishDirectly = false) => {
    const action = publishDirectly ? 'setujui dan publikasikan' : 'setujui';
    const result = await showAlert.confirm(
      publishDirectly ? 'Setujui & Publikasikan' : 'Setujui Informasi',
      `Apakah Anda yakin ingin ${action} informasi "${item.judul}"?`,
      publishDirectly ? 'Ya, Setujui & Publikasikan' : 'Ya, Setujui'
    );
    if (!result.isConfirmed) return;

    try {
      await api.post(`/master/informasi/${item.id}/approve`, { publish: publishDirectly });
      void invalidateAktif();
      showAlert.success(`Informasi berhasil di${action}`);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menyetujui informasi');
    }
  };

  const handleOpenReject = (item) => {
    setRejectingId(item.id);
    setRejectReason('');
    setIsRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      showAlert.error('Alasan penolakan wajib diisi');
      return;
    }

    try {
      await api.post(`/master/informasi/${rejectingId}/reject`, {
        rejected_reason: rejectReason,
      });
      showAlert.success('Informasi berhasil ditolak');
      setIsRejectModalOpen(false);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menolak informasi');
    }
  };

  const handlePublish = async (item) => {
    const result = await showAlert.confirm(
      'Publikasikan Informasi',
      `Publikasikan informasi "${item.judul}" ke dashboard?`,
      'Ya, Publikasikan'
    );
    if (!result.isConfirmed) return;

    try {
      await api.post(`/master/informasi/${item.id}/publish`);
      void invalidateAktif();
      showAlert.success('Informasi berhasil dipublikasikan');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal mempublikasikan informasi');
    }
  };

  const handlePageChange = (page) => {
    fetchData(page);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData(1);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const getPlainText = (richText) => {
    if (!richText) return '';
    let text = String(richText).trim();

    // If Slate JSON array
    if (text.startsWith('[') && text.endsWith(']')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].children) {
          return parsed.map(node => {
            if (node.children) {
              return node.children.map(child => child.text || '').join('');
            }
            return '';
          }).join(' ').replace(/\s+/g, ' ').trim();
        }
      } catch {
        // not json, continue
      }
    }

    // Decode HTML entities and extract text using DOMParser (loop up to 3 times for double encoding)
    if (typeof DOMParser !== 'undefined') {
      try {
        let loops = 0;
        while ((/<[^>]+>|&[a-z0-9#]+;/i.test(text)) && loops < 3) {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          const decoded = doc.body.textContent;
          if (decoded === text) break;
          text = decoded || text;
          loops++;
        }
      } catch {
        // fallback
      }
    }

    // Clean any remaining tags, nbsp, and excess whitespace
    return text
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Can this user edit this item?
  const canEdit = (item) => {
    if (isAdmin) return true;
    if (isOperator && item.created_by === user?.id && ['draft', 'rejected'].includes(item.status)) return true;
    return false;
  };

  // Determine which status options operator can set in the form
  const getStatusOptionsForForm = () => {
    if (isAdmin) {
      return STATUS_OPTIONS;
    }
    // Operator: only draft or pending
    return STATUS_OPTIONS.filter(s => ['draft', 'pending'].includes(s.value));
  };

  const actionDropdownItems = [
    {
      label: 'Tambah Informasi Baru',
      icon: <Plus size={16} />,
      onClick: handleAdd,
    },
    {
      label: 'Muat Ulang Data',
      icon: <RefreshCw size={16} />,
      onClick: () => fetchData(pagination.page),
    },
    { divider: true },
    {
      label: 'Reset Filter',
      onClick: () => {
        setFilterStatus('');
        setFilterKategori('');
        setSearch('');
        fetchData(1, { status: '', kategori: '', search: '' });
      },
    },
  ];

  // Hitung ringkasan status dari summary backend (fallback lokal bila belum tersedia)
  const getStatusCount = (statusKey) => {
    if (summary && summary[statusKey] !== undefined && summary[statusKey] !== null) {
      return summary[statusKey];
    }
    if (statusKey === 'all') {
      return summary?.total ?? (!filterStatus ? pagination.total : data.length);
    }
    return data.filter((item) => item.status === statusKey).length;
  };

  const summaryPillItems = [
    { key: 'all', label: 'Semua', count: getStatusCount('all'), icon: <Layers size={14} />, variant: 'emerald' },
    { key: 'draft', label: 'Draft', count: getStatusCount('draft'), icon: <FileText size={14} />, variant: 'slate' },
    { key: 'pending', label: 'Menunggu', count: getStatusCount('pending'), icon: <Clock size={14} />, variant: 'amber' },
    { key: 'approved', label: 'Disetujui', count: getStatusCount('approved'), icon: <CheckCircle2 size={14} />, variant: 'blue' },
    { key: 'published', label: 'Tayang', count: getStatusCount('published'), icon: <Globe size={14} />, variant: 'teal' },
    { key: 'rejected', label: 'Ditolak', count: getStatusCount('rejected'), icon: <XCircle size={14} />, variant: 'rose' },
    { key: 'archived', label: 'Arsip', count: getStatusCount('archived'), icon: <Archive size={14} />, variant: 'violet' },
  ];

  return (
    <Layout title="Informasi">
      <PageLoading visible={loading} />
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          icon={<Info size={22} />}
          title="Informasi"
          subtitle={isAdmin ? 'Kelola dan setujui informasi pemberitahuan untuk dashboard' : 'Buat dan ajukan informasi pemberitahuan'}
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master', to: '#' },
            { label: 'Informasi', to: '#' }
          ]}
        />

        {/* Pill Ringkasan Status & Filter Cepat */}
        <SummaryPillTabs
          items={summaryPillItems}
          activeKey={filterStatus || 'all'}
          onChange={handleStatusPillChange}
        />

        {/* Toolbar Container */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 flex-1 w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
              <Input
                type="text"
                placeholder="Cari judul atau isi informasi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="w-full sm:w-48">
              <Select
                value={filterKategori}
                onChange={(e) => setFilterKategori(e.target.value)}
              >
                <option value="">Semua Kategori</option>
                {KATEGORI_OPTIONS.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">Semua Status</option>
                {STATUS_OPTIONS.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
            </div>
            <Button type="submit" variant="outline" className="shrink-0">
              Cari
            </Button>
          </form>

          <div className="flex items-center gap-2 w-full lg:w-auto justify-end shrink-0">
            <Button onClick={handleAdd} className="flex items-center gap-2">
              <Plus size={16} />
              Tambah Informasi
            </Button>
            <ActionDropdown items={actionDropdownItems} label="Aksi" />
          </div>
        </div>

        {/* Table */}
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100/90 dark:bg-gray-800 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3 font-semibold w-10 text-center">No</th>
                  <th className="px-4 py-3 font-semibold min-w-[200px]">Judul</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Tags</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-center">Tampil</th>
                  <th className="px-4 py-3 font-semibold">Durasi</th>
                  <th className="px-4 py-3 font-semibold text-center min-w-[180px]">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-6 mx-auto"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-10"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-40"></div></td>
                      <td className="px-4 py-3"><div className="h-8 w-20 bg-gray-200 dark:bg-gray-700 rounded mx-auto"></div></td>
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-text-muted">
                      <div className="flex flex-col items-center gap-2">
                        <Info size={32} className="text-gray-300" />
                        <p>Tidak ada data informasi</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.map((item, index) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-3 text-center text-text-muted text-xs">
                        {(pagination.page - 1) * pagination.limit + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-text-main line-clamp-1">{item.judul}</div>
                        <div className="text-xs text-text-muted mt-0.5 line-clamp-1">
                          {getPlainText(item.isi_berita).substring(0, 80)}...
                        </div>
                        {item.pembuat_berita && (
                          <div className="text-xs text-text-muted mt-0.5">
                            oleh: {item.pembuat_berita}
                          </div>
                        )}
                        {/* Show rejection reason */}
                        {item.status === 'rejected' && item.rejected_reason && (
                          <div className="mt-1 text-xs text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
                            Alasan ditolak: {item.rejected_reason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-text-muted text-sm">
                        {item.kategori || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(item.cloud_tags) && item.cloud_tags.length > 0 ? (
                            item.cloud_tags.slice(0, 3).map((tag, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200"
                              >
                                {tag}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-text-muted">-</span>
                          )}
                          {Array.isArray(item.cloud_tags) && item.cloud_tags.length > 3 && (
                            <span className="text-[10px] text-text-muted">+{item.cloud_tags.length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(item.status)}</td>
                      <td className="px-4 py-3 text-center">
                        {item.is_tampil ? (
                          <Eye size={18} className="text-green-500 inline" />
                        ) : (
                          <EyeOff size={18} className="text-gray-400 inline" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {item.tampil_dari || item.tampil_sampai ? (
                          <div className="flex items-center gap-1">
                            <Clock size={12} />
                            <span>
                              {formatDate(item.tampil_dari)} — {formatDate(item.tampil_sampai)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-text-muted">Tanpa batas</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          {/* Detail */}
                          <Button intent="view" onClick={() => handleDetail(item)} title="Detail">
                            <Info size={18} />
                          </Button>

                          {/* Operator: Submit for approval (draft/rejected) */}
                          {isOperator && ['draft', 'rejected'].includes(item.status) && item.created_by === user?.id && (
                            <Button
                              intent="edit"
                              onClick={() => handleSubmitForApproval(item)}
                              title="Ajukan Persetujuan"
                            >
                              <Send size={18} />
                            </Button>
                          )}

                          {/* Admin: Approve (pending) */}
                          {isAdmin && item.status === 'pending' && (
                            <>
                              <Button
                                intent="edit"
                                onClick={() => handleApprove(item, true)}
                                title="Setujui & Publikasikan"
                                className="!bg-green-50 !text-green-600 hover:!bg-green-100 dark:!bg-green-900/20 dark:!text-green-400"
                              >
                                <Check size={18} />
                              </Button>
                              <Button
                                intent="delete"
                                onClick={() => handleOpenReject(item)}
                                title="Tolak"
                              >
                                <XCircle size={18} />
                              </Button>
                            </>
                          )}

                          {/* Admin: Publish (approved/archived) */}
                          {isAdmin && ['approved', 'archived'].includes(item.status) && (
                            <Button
                              intent="edit"
                              onClick={() => handlePublish(item)}
                              title="Publikasikan"
                              className="!bg-green-50 !text-green-600 hover:!bg-green-100 dark:!bg-green-900/20 dark:!text-green-400"
                            >
                              <Globe size={18} />
                            </Button>
                          )}

                          {/* Edit */}
                          {canEdit(item) && (
                            <Button intent="edit" onClick={() => handleEdit(item)} title="Edit">
                              <Pencil size={18} />
                            </Button>
                          )}

                          {/* Delete: Admin only */}
                          {isAdmin && (
                            <Button intent="delete" onClick={() => handleDelete(item)} title="Hapus">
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

          {pagination.lastPage > 1 && (
            <div className="p-4 border-t border-gray-100 dark:border-gray-700/80">
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.lastPage}
                totalItems={pagination.total}
                itemsPerPage={pagination.limit}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </Card>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Informasi' : 'Edit Informasi'}
        className="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">Judul <span className="text-red-500">*</span></label>
              <Input
                type="text"
                value={formData.judul}
                onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                placeholder="Judul informasi..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">Kategori</label>
              <Select
                value={formData.kategori}
                onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
              >
                <option value="">Pilih Kategori</option>
                {KATEGORI_OPTIONS.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-main mb-1">Isi Berita <span className="text-red-500">*</span></label>
            <RichTextEditor
              value={formData.isi_berita}
              onChange={(val) => setFormData({ ...formData, isi_berita: val })}
              placeholder="Tulis isi berita..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-main mb-1">Cloud Tags</label>
            <TagInput
              tags={formData.cloud_tags}
              onChange={(tags) => setFormData({ ...formData, cloud_tags: tags })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">Pembuat Berita</label>
              <Input
                type="text"
                value={formData.pembuat_berita}
                onChange={(e) => setFormData({ ...formData, pembuat_berita: e.target.value })}
                placeholder="Nama pembuat..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">Status</label>
              <Select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                {getStatusOptionsForForm().map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
              {isOperator && (
                <p className="text-xs text-text-muted mt-1">
                  Pilih "Menunggu Persetujuan" untuk mengajukan ke admin
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">Tampil Dari</label>
              <Input
                type="datetime-local"
                value={formData.tampil_dari}
                onChange={(e) => setFormData({ ...formData, tampil_dari: e.target.value })}
              />
              <p className="text-xs text-text-muted mt-1">Kosongkan untuk tanpa batas awal</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">Tampil Sampai</label>
              <Input
                type="datetime-local"
                value={formData.tampil_sampai}
                onChange={(e) => setFormData({ ...formData, tampil_sampai: e.target.value })}
              />
              <p className="text-xs text-text-muted mt-1">Kosongkan untuk tanpa batas akhir</p>
            </div>
          </div>

          {/* is_tampil toggle - only for admin */}
          {isAdmin && (
            <div className="flex items-center gap-3">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_tampil}
                  onChange={(e) => setFormData({ ...formData, is_tampil: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
              </label>
              <span className="text-sm font-medium text-text-main">Tampilkan di Dashboard</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Tolak Informasi"
        className="max-w-lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">
              Alasan Penolakan <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main placeholder-gray-400 focus:outline-none transition-all"
              placeholder="Tuliskan alasan penolakan..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={() => setIsRejectModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" intent="delete" onClick={handleReject}>
              Tolak
            </Button>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Detail Informasi"
        className="max-w-3xl"
      >
        {detailItem && (
          <div className="space-y-5">
            {/* Judul */}
            <h2 className="text-xl font-bold text-text-main leading-snug">{detailItem.judul}</h2>

            {/* Rejection alert */}
            {detailItem.status === 'rejected' && detailItem.rejected_reason && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <div className="text-sm font-semibold text-red-700 dark:text-red-400 mb-1">Alasan Penolakan:</div>
                <div className="text-sm text-red-600 dark:text-red-300">{detailItem.rejected_reason}</div>
              </div>
            )}

            {/* Metadata Table */}
            <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                    <td className="px-4 py-2.5 text-text-muted font-medium w-[160px] whitespace-nowrap">Status</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        {getStatusBadge(detailItem.status)}
                        {detailItem.is_tampil ? (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600"><Eye size={12} /> Ditampilkan</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-gray-400"><EyeOff size={12} /> Disembunyikan</span>
                        )}
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-text-muted font-medium whitespace-nowrap">Kategori</td>
                    <td className="px-4 py-2.5 text-text-main">{detailItem.kategori || '-'}</td>
                  </tr>
                  <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                    <td className="px-4 py-2.5 text-text-muted font-medium whitespace-nowrap">Pembuat</td>
                    <td className="px-4 py-2.5 text-text-main font-medium">{detailItem.pembuat_berita || '-'}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-text-muted font-medium whitespace-nowrap">Durasi Tayang</td>
                    <td className="px-4 py-2.5 text-text-main">
                      {(detailItem.tampil_dari || detailItem.tampil_sampai) ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} className="text-text-muted" />
                          {formatDate(detailItem.tampil_dari)} WIB - {formatDate(detailItem.tampil_sampai)} WIB
                        </span>
                      ) : (
                        <span className="text-text-muted">Tanpa batas waktu</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Cloud Tags */}
            {Array.isArray(detailItem.cloud_tags) && detailItem.cloud_tags.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-text-main mb-2">Cloud Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {detailItem.cloud_tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
                    >
                      <Tag size={12} />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Isi Berita */}
            <div>
              <h4 className="text-sm font-semibold text-text-main mb-2">Isi Berita</h4>
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <RichTextContent content={detailItem.isi_berita} />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default Informasi;
