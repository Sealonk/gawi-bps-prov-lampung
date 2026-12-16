import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { filterTahunQueryKey } from '../../hooks/useFilterTahunOptions';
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
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../constants/roles';
import { satkerLookupQuery } from '../../services/satuanKerjaService';
import { showAlert } from '../../lib/sweetalert';
import { Plus, Pencil, Trash2, Info, Sliders, Layers, CheckCircle2, AlertCircle, Globe, Lock } from 'lucide-react';

const Configs = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, lastPage: 1, total: 0, limit: 15 });
  const [search, setSearch] = useState('');
  const [selectedSatker, setSelectedSatker] = useState('');
  const [activePill, setActivePill] = useState('all');
  const [summary, setSummary] = useState({});
  const [satkerOptions, setSatkerOptions] = useState([]);
  const [satkerLoading, setSatkerLoading] = useState(false);
  const [availableKeys, setAvailableKeys] = useState({});
  const [showAvailableKeys, setShowAvailableKeys] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    satuan_kerja_kode: '',
    key: '',
    value: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const isSuperAdmin = checkRole(user, SUPERADMIN_ROLES);
  const userSatkerKode = user?.satuan_kerja?.kode || user?.pegawai?.satuan_kerja_kode || null;
  const canManage = isSuperAdmin || hasPermission('master.config.manage');

  useEffect(() => {
    fetchData();
    fetchSatkers();
    fetchAvailableKeys();
  }, []);

  const fetchData = async (page = 1, pillOverride = activePill) => {
    setLoading(true);
    try {
      const params = { page, per_page: pagination.limit };
      if (search) params.search = search;
      if (selectedSatker) params.satuan_kerja_kode = selectedSatker;
      if (pillOverride && pillOverride !== 'all') {
        if (pillOverride === 'public' || pillOverride === 'private') {
          params.visibility = pillOverride;
        } else {
          params.status = pillOverride;
        }
      }

      const response = await api.get('/master/configs', { params });
      const result = response.data;
      setData(result.data.data || []);
      setSummary(result.summary || result.data?.summary || {});
      setPagination({
        page: result.data.current_page || 1,
        lastPage: result.data.last_page || 1,
        total: result.data.total || 0,
        limit: result.data.per_page || 15,
      });
      setAvailableKeys(result.available_keys || {});
    } catch (error) {
      console.error('Failed to fetch configs', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSatkers = async () => {
    setSatkerLoading(true);
    try {
      const response = await queryClient.fetchQuery(satkerLookupQuery({ per_page: 1000, active_only: 1 }));
      const body = response;

      let items = [];
      if (Array.isArray(body)) {
        items = body;
      } else if (Array.isArray(body?.data)) {
        items = body.data;
      } else if (Array.isArray(body?.data?.data)) {
        items = body.data.data;
      } else if (Array.isArray(body?.data?.data?.data)) {
        items = body.data.data.data;
      }

      items.sort((a, b) =>
        String(a?.kode || '').localeCompare(String(b?.kode || ''), undefined, { numeric: true })
      );
      setSatkerOptions(items);
    } catch (error) {
      console.error('Failed to fetch satkers', error);
      setSatkerOptions([]);
    } finally {
      setSatkerLoading(false);
    }
  };

  const fetchAvailableKeys = async () => {
    try {
      const response = await api.get('/master/configs/lookup');
      setAvailableKeys(response.data.data || {});
    } catch (error) {
      console.error('Failed to fetch available keys', error);
    }
  };

  const handleAdd = () => {
    setModalMode('add');
    setEditingId(null);
    setFormData({
      satuan_kerja_kode: userSatkerKode || '',
      key: '',
      value: '',
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setModalMode('edit');
    setEditingId(item.id);
    setFormData({
      satuan_kerja_kode: item.satuan_kerja_kode || '',
      key: String(item.key || '').toUpperCase(),
      value: Array.isArray(item.value) ? JSON.stringify(item.value, null, 2) : String(item.value),
      description: item.description || '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await showAlert.confirm(
      'Hapus Config',
      `Apakah Anda yakin ingin menghapus config "${item.key}"?`,
      'Ya, Hapus'
    );
    if (!result.isConfirmed) return;

    try {
      await api.delete(`/master/configs/${item.id}`);
      void queryClient.invalidateQueries({ queryKey: filterTahunQueryKey });
      showAlert.success('Config berhasil dihapus');
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error('Gagal menghapus config');
    }
  };

  const handleSubmit = async () => {
    if (!formData.key || !formData.value) {
      showAlert.error('Key dan Value wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      let parsedValue = formData.value;
      try {
        parsedValue = JSON.parse(formData.value);
      } catch {
        // Keep as string if not valid JSON
      }

      const payload = {
        satuan_kerja_kode: formData.satuan_kerja_kode || null,
        key: formData.key,
        value: parsedValue,
        description: formData.description,
      };

      if (modalMode === 'add') {
        await api.post('/master/configs', payload);
        showAlert.success('Config berhasil ditambahkan');
      } else {
        await api.put(`/master/configs/${editingId}`, payload);
        showAlert.success('Config berhasil diperbarui');
      }
      void queryClient.invalidateQueries({ queryKey: filterTahunQueryKey });

      setIsModalOpen(false);
      fetchData(pagination.page);
    } catch (error) {
      showAlert.error(error.response?.data?.message || 'Gagal menyimpan config');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePageChange = (page) => {
    fetchData(page);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData(1);
  };

  const getSatkerName = (kode) => {
    if (!kode) return 'Global (Semua SatKer)';
    const satker = satkerOptions.find((s) => String(s?.kode) === String(kode));
    return satker ? satker.nama : kode;
  };

  const getKeyValue = (value) => {
    if (Array.isArray(value)) {
      return `${value.length} item(s)`;
    }
    const str = String(value);
    return str.length > 50 ? str.substring(0, 50) + '...' : str;
  };

  const availableKeyRows = React.useMemo(() => {
    const entries = Object.entries(availableKeys || {});
    return entries
      .map(([key, meta]) => ({
        key: String(key || '').toUpperCase(),
        label: meta?.label || '-',
        type: meta?.type || '-',
        description: meta?.description || '-',
      }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }, [availableKeys]);

  const summaryTabs = React.useMemo(() => {
    if (summary.public !== undefined || summary.private !== undefined) {
      return [
        {
          key: 'all',
          label: 'Semua',
          count: summary.total ?? pagination.total ?? 0,
          icon: <Layers size={14} />,
          variant: 'emerald',
        },
        {
          key: 'public',
          label: 'Publik',
          count: summary.public ?? 0,
          icon: <Globe size={14} />,
          variant: 'teal',
        },
        {
          key: 'private',
          label: 'Privat',
          count: summary.private ?? 0,
          icon: <Lock size={14} />,
          variant: 'amber',
        },
      ];
    }

    return [
      {
        key: 'all',
        label: 'Semua',
        count: summary.total ?? pagination.total ?? 0,
        icon: <Layers size={14} />,
        variant: 'emerald',
      },
      {
        key: 'terisi',
        label: 'Terisi',
        count: summary.terisi ?? 0,
        icon: <CheckCircle2 size={14} />,
        variant: 'teal',
      },
      {
        key: 'kosong',
        label: 'Kosong',
        count: summary.kosong ?? 0,
        icon: <AlertCircle size={14} />,
        variant: 'amber',
      },
    ];
  }, [summary, pagination.total]);

  return (
    <Layout title="Configs">
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Sliders size={22} />}
          title="Configs"
          subtitle="Kelola konfigurasi default per satuan kerja."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Configs', to: '#' }
          ]}
          actions={
            canManage && (
              <Button onClick={handleAdd} className="flex items-center gap-2">
                <Plus size={16} />
                Tambah Config
              </Button>
            )
          }
        />

        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-text-main">Available Keys</div>
              <div className="text-xs text-text-muted mt-1">
                Key harus menggunakan format huruf besar (A-Z), angka (0-9), dan underscore (_).
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAvailableKeys((v) => !v)}
              className="shrink-0"
            >
              {showAvailableKeys ? 'Sembunyikan' : 'Tampilkan'}
            </Button>
          </div>

          {showAvailableKeys && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3 font-medium">Key</th>
                    <th className="px-4 py-3 font-medium">Label</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {availableKeyRows.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-4 py-6 text-text-muted text-center">
                        Tidak ada daftar key.
                      </td>
                    </tr>
                  ) : (
                    availableKeyRows.map((row) => (
                      <tr key={row.key} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-text-main">{row.key}</td>
                        <td className="px-4 py-3 text-text-main">{row.label}</td>
                        <td className="px-4 py-3 text-text-muted">{row.type}</td>
                        <td className="px-4 py-3 text-text-muted text-xs">{row.description}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Filters */}
        <Card>
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={activePill}
            onChange={(key) => {
              setActivePill(key);
              fetchData(1, key);
            }}
          />
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Cari config..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-64">
              <Select
                value={selectedSatker}
                onChange={(e) => setSelectedSatker(e.target.value)}
              >
                <option value="">Semua SatKer</option>
                {satkerLoading && satkerOptions.length === 0 && (
                  <option value="__loading__" disabled>
                    Memuat satuan kerja...
                  </option>
                )}
                {satkerOptions.map((s) => (
                  <option key={String(s.kode)} value={String(s.kode)}>
                    {s.nama}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" variant="outline">
              Cari
            </Button>
          </form>
        </Card>

        {/* Table */}
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 font-medium">Satuan Kerja</th>
                  <th className="px-4 py-3 font-medium">Key</th>
                  <th className="px-4 py-3 font-medium">Value</th>
                  <th className="px-4 py-3 font-medium">Deskripsi</th>
                  <th className="px-4 py-3 font-medium text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-40"></div></td>
                      <td className="px-4 py-3"><div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded mx-auto"></div></td>
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-text-muted">
                      <div className="flex flex-col items-center gap-2">
                        <Info size={32} className="text-gray-300" />
                        <p>Tidak ada data config</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                        {getSatkerName(item.satuan_kerja_kode)}
                      </td>
                      <td className="px-4 py-3 font-medium text-text-main">
                        {availableKeys[String(item.key || '').toUpperCase()]?.label || String(item.key || '').toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-text-muted">
                        <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                          {getKeyValue(item.value)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-text-muted text-xs">
                        {item.description || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          {canManage && (
                            <>
                              <Button intent="edit" onClick={() => handleEdit(item)} title="Edit">
                                <Pencil size={20} />
                              </Button>
                              <Button intent="delete" onClick={() => handleDelete(item)} title="Hapus">
                                <Trash2 size={20} />
                              </Button>
                            </>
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
            <div className="mt-4">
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

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Config' : 'Edit Config'}
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">Satuan Kerja</label>
            <Select
              value={formData.satuan_kerja_kode}
              onChange={(e) => setFormData({ ...formData, satuan_kerja_kode: e.target.value })}
            >
              <option value="">Global (Semua SatKer)</option>
              {satkerLoading && satkerOptions.length === 0 && (
                <option value="__loading__" disabled>
                  Memuat satuan kerja...
                </option>
              )}
              {satkerOptions.map((s) => (
                <option key={String(s.kode)} value={String(s.kode)}>
                  {s.nama}
                </option>
              ))}
            </Select>
            <p className="text-xs text-text-muted mt-1">Kosongkan untuk config global yang berlaku untuk semua satker</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-main mb-1">Key</label>
            <Input
              type="text"
              value={formData.key}
              onChange={(e) => setFormData({ ...formData, key: String(e.target.value || '').toUpperCase() })}
              placeholder="Masukkan key config..."
              disabled={modalMode === 'edit'}
            />
            {formData.key && availableKeys[formData.key] && (
              <p className="text-xs text-text-muted mt-1">{availableKeys[formData.key].description}</p>
            )}
            {!availableKeys[formData.key] && (
              <p className="text-xs text-text-muted mt-1">Gunakan format: A-Z, 0-9, underscore (_)</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-main mb-1">Value</label>
            <textarea
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: e.target.value })}
              rows={6}
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main placeholder-gray-400 focus:outline-none transition-all font-mono"
              placeholder='Contoh: ["Item 1", "Item 2"] atau text biasa'
            />
            <p className="text-xs text-text-muted mt-1">Gunakan format JSON array untuk list, atau text biasa untuk string</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-main mb-1">Deskripsi (Opsional)</label>
            <Input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Deskripsi tambahan..."
            />
          </div>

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
    </Layout>
  );
};

export default Configs;
