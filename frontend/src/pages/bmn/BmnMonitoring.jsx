import React, { useMemo, useRef } from 'react';
import Chart from 'react-apexcharts';
import {
  BarChart2,
  Laptop,
  Plus,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  UserCheck,
  ScanLine,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Select from '../../components/ui/Select';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { BMN_SUPERADMIN_ROLES } from '../../constants/roles';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import useBmnMonitoring from '../../hooks/useBmnMonitoring';
import BmnInventoryTable from './components/BmnInventoryTable';
import BmnBarangFormModal from './components/BmnBarangFormModal';
import BmnBarangDetailModal from './components/BmnBarangDetailModal';
import BmnTrackingModal from './components/BmnTrackingModal';
import BmnQrScannerModal from './components/BmnQrScannerModal';
import BmnQrLabelModal from './components/BmnQrLabelModal';
import BmnClearanceModal from './components/BmnClearanceModal';

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(val) || 0);

const normalizeRole = (val) =>
  String(typeof val === 'string' ? val : val?.name || val?.slug || val?.role_name || '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '');

const BmnMonitoring = () => {
  const { user } = useAuth();
  const { mode } = useTheme();
  const { yearOptions } = useFilterTahunOptions();
  const importInputRef = useRef(null);

  const isSuperadmin = useMemo(() => {
    if (user?.is_superadmin === true) return true;

    const rawRoles = [
      ...(Array.isArray(user?.role_names) ? user.role_names : []),
      ...(Array.isArray(user?.roles) ? user.roles : []),
      ...(user?.role ? [user.role] : []),
      ...(user?.role_name ? [user.role_name] : []),
      ...(user?.active_role ? [user.active_role] : []),
    ];

    const userRoles = rawRoles.map(normalizeRole).filter(Boolean);
    const allowedRoles = (Array.isArray(BMN_SUPERADMIN_ROLES) ? BMN_SUPERADMIN_ROLES : [])
      .map(normalizeRole)
      .filter(Boolean);

    return userRoles.some((r) => allowedRoles.includes(r) || r === 'superadmin');
  }, [user]);

  const m = useBmnMonitoring();
  const isDark = mode === 'dark';

  const chartConfig = useMemo(() => {
    const axisColor = isDark ? '#94a3b8' : '#64748b';
    if (m.chartView === 'kondisi') {
      return {
        series: [{ name: 'Jumlah Aset', data: [m.summary.kondisi_baik || 0, m.summary.kondisi_rusak_ringan || 0, m.summary.kondisi_rusak_berat || 0] }],
        options: {
          chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
          colors: ['#10b981', '#f59e0b', '#ef4444'],
          plotOptions: { bar: { distributed: true, borderRadius: 6, columnWidth: '40%' } },
          xaxis: { categories: ['Kondisi Baik', 'Rusak Ringan', 'Rusak Berat'], labels: { style: { colors: axisColor, fontSize: '12px' } } },
          yaxis: { labels: { style: { colors: axisColor } } },
          legend: { show: false },
          tooltip: { theme: isDark ? 'dark' : 'light' },
        },
      };
    }
    if (m.chartView === 'jenis') {
      const jenisList = m.summary.jenis_list || [];
      const labels = jenisList.length ? jenisList.map((j) => j.jenis_bmn) : ['Laptop', 'Camera', 'Video Conference'];
      const counts = jenisList.length ? jenisList.map((j) => Number(j.total) || 0) : [0, 0, 0];
      return {
        series: [{ name: 'Jumlah Unit', data: counts }],
        options: {
          chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
          colors: ['#0284c7', '#0d9488', '#6366f1', '#f59e0b', '#ec4899'],
          plotOptions: { bar: { distributed: true, borderRadius: 6, columnWidth: '40%' } },
          xaxis: { categories: labels, labels: { style: { colors: axisColor, fontSize: '11px' } } },
          yaxis: { labels: { style: { colors: axisColor } } },
          legend: { show: false },
          tooltip: { theme: isDark ? 'dark' : 'light' },
        },
      };
    }
    return {
      series: [
        { name: 'Khusus TIK (Unit)', data: [m.summary.total_tik || 0] },
        { name: 'Non-TIK (Unit)', data: [m.summary.total_non_tik || 0] },
      ],
      options: {
        chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
        colors: ['#3b82f6', '#8b5cf6'],
        plotOptions: { bar: { horizontal: false, columnWidth: '35%', borderRadius: 6 } },
        xaxis: { categories: ['Inventaris BMN'], labels: { style: { colors: axisColor, fontSize: '12px' } } },
        yaxis: { labels: { style: { colors: axisColor } } },
        legend: { position: 'top', labels: { colors: isDark ? '#cbd5e1' : '#475569' } },
        tooltip: { theme: isDark ? 'dark' : 'light' },
      },
    };
  }, [m.chartView, m.summary, isDark]);

  const selectedObjects = useMemo(
    () => m.items.filter((it) => m.selectedIds.includes(it.id)),
    [m.items, m.selectedIds]
  );

  return (
    <Layout>
      <PageLoading visible={m.loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<BarChart2 size={22} />}
          title="Monitoring BMN"
          subtitle="Visualisasi, pelacakan kondisi fisik, QR label, dan pemantauan inventaris Barang Milik Negara."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'BMN', to: '#' },
            { label: 'Monitoring', to: '/bmn/monitoring' },
          ]}
        />

        {/* Filter Panel */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-2xs">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Satuan Kerja
                  </label>
                  {m.summary.meta?.can_filter_satker === false && (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      (Terkunci ke Satker Anda)
                    </span>
                  )}
                </div>
                <Select
                  value={m.filterSatker}
                  onChange={(e) => { m.setFilterSatker(e.target.value); m.setCurrentPage(1); m.setSelectedIds([]); }}
                  disabled={m.summary.meta?.can_filter_satker === false}
                  className="w-full h-10 text-sm rounded-xl disabled:bg-gray-100 disabled:opacity-85"
                >
                  <option value="">Semua Satuan Kerja</option>
                  {m.satuanKerjaList.map((s) => (
                    <option key={s.kode} value={s.kode}>[{s.kode}] {s.nama}</option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Tahun Perolehan
                </label>
                <Select
                  value={m.filterTahun}
                  onChange={(e) => { m.setFilterTahun(e.target.value); m.setCurrentPage(1); m.setSelectedIds([]); }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Tahun</option>
                  {(yearOptions || [String(new Date().getFullYear())]).map((th) => (
                    <option key={th} value={th}>{th}</option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Kategori BMN
                </label>
                <Select
                  value={m.filterKategori}
                  onChange={(e) => {
                    m.setFilterKategori(e.target.value);
                    if (e.target.value) m.setActiveTab(e.target.value);
                    m.setCurrentPage(1);
                    m.setSelectedIds([]);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Kategori</option>
                  <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
                  <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={importInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) m.handleImportExcel(file);
                  e.target.value = '';
                }}
                className="hidden"
              />

              <Button variant="primary" onClick={m.refreshAll} className="h-10 px-4 rounded-xl shadow-xs">
                Tampilkan
              </Button>

              <Button
                variant="secondary"
                onClick={() => m.setIsScanModalOpen(true)}
                className="h-10 px-3.5 rounded-xl flex items-center gap-1.5"
                title="Scan QR Code / Cek Cepat NUP Aset"
              >
                <ScanLine size={16} className="text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-semibold">Scan QR</span>
              </Button>

              <Button
                variant="secondary"
                onClick={() => m.setIsClearanceModalOpen(true)}
                className="h-10 px-3.5 rounded-xl flex items-center gap-1.5"
                title="Cek Bebas BMN Pegawai (Mutasi / Pensiun)"
              >
                <UserCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline text-xs font-semibold">Cek Bebas BMN</span>
              </Button>

              {isSuperadmin && (
                <Button
                  variant="primary"
                  onClick={() => { m.setEditingItem(null); m.setFormErrors({}); m.setIsFormModalOpen(true); }}
                  className="h-10 px-3.5 rounded-xl flex items-center gap-1.5"
                >
                  <Plus size={16} />
                  <span className="text-xs font-semibold">Tambah Aset</span>
                </Button>
              )}

              <ActionDropdown
                label="Aksi"
                items={[
                  ...(m.selectedIds.length > 0
                    ? [{
                        label: `Cetak Label QR Terpilih (${m.selectedIds.length})`,
                        icon: <QrCode size={14} />,
                        onClick: () => m.handleOpenBatchQr(m.selectedIds, { fallbackItems: selectedObjects }),
                      }]
                    : []),
                  {
                    label: m.pagination.total > 0
                      ? `Cetak Semua Label QR (${m.pagination.total})`
                      : 'Cetak Semua Label QR',
                    icon: <QrCode size={14} />,
                    onClick: () => m.handleOpenBatchQr([], { all: true }),
                  },
                  ...(isSuperadmin
                    ? [
                        { label: 'Unduh Template Excel BMN', icon: <Download size={14} />, onClick: m.handleDownloadTemplate },
                        { label: 'Import Master Excel BMN', icon: <Upload size={14} />, onClick: () => importInputRef.current?.click() },
                        { divider: true },
                      ]
                    : [{ divider: true }]),
                  { label: 'Ekspor Data Excel (.xlsx)', icon: <Download size={14} />, onClick: m.handleExportCsv },
                  { label: 'Muat Ulang', icon: <RefreshCw size={14} />, onClick: m.refreshAll },
                ]}
              />
            </div>
          </div>
        </div>

        {/* 4 Kartu Readiness Operasional */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Siap Pakai (Ready)', val: m.summary.readiness?.tersedia ?? 0, icon: <CheckCircle2 size={20} />, color: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' },
            { label: 'Pemegang Tetap', val: m.summary.readiness?.dipakai_tetap ?? 0, icon: <Laptop size={20} />, color: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' },
            { label: 'Sedang Dipinjam', val: m.summary.readiness?.sedang_dipinjam ?? 0, icon: <RefreshCw size={20} />, color: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' },
            { label: 'Dalam Perbaikan', val: m.summary.readiness?.dalam_perbaikan ?? 0, icon: <AlertTriangle size={20} />, color: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${stat.color}`}>{stat.icon}</div>
              <div>
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{stat.label}</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{stat.val} <span className="text-xs font-normal text-gray-500">Unit</span></p>
              </div>
            </div>
          ))}
        </div>

        {/* Visualisasi Grafik */}
        <Card className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-gray-100 dark:border-gray-800 pb-3">
            <div className="flex items-center gap-2">
              <BarChart2 className="size-4 text-primary" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                {m.chartView === 'kondisi'
                  ? 'Visualisasi Peta Kondisi Fisik BMN'
                  : m.chartView === 'jenis'
                  ? 'Visualisasi Sebaran Jenis Peralatan BMN'
                  : 'Visualisasi BMN per Kategori (Khusus TIK vs Non-TIK)'}
                {m.filterTahun ? ` - Tahun ${m.filterTahun}` : ''}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { key: 'kategori', label: 'Kategori' },
                { key: 'kondisi', label: 'Kondisi Fisik' },
                { key: 'jenis', label: 'Jenis Peralatan' },
              ].map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => m.setChartView(v.key)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors ${
                    m.chartView === v.key
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-transparent hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 sm:h-72">
            <Chart options={chartConfig.options} series={chartConfig.series} type="bar" height="100%" />
          </div>
        </Card>

        {/* Executive Analytical Insights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20 rounded-2xl p-4">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">Tingkat Kelaikan Fisik</span>
            <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {Math.round(((m.summary.kondisi_baik || 0) / (m.summary.total_barang || 1)) * 100)}%
              <span className="text-xs font-normal text-gray-500 ml-2">({m.summary.kondisi_baik} dari {m.summary.total_barang} unit baik)</span>
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent border border-blue-500/20 rounded-2xl p-4">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">Tingkat Utilisasi Aset</span>
            <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {Math.round((((m.summary.readiness?.dipakai_tetap || 0) + (m.summary.readiness?.sedang_dipinjam || 0)) / (m.summary.total_barang || 1)) * 100)}%
              <span className="text-xs font-normal text-gray-500 ml-2">(Aktif Bertugas / Lapangan)</span>
            </p>
          </div>
          <div className="bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent border border-indigo-500/20 rounded-2xl p-4">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">Nilai Buku Perolehan</span>
            <p className="text-xl font-black text-gray-900 dark:text-white mt-1 truncate">{formatRupiah(m.summary.total_nilai || 0)}</p>
          </div>
        </div>

        {/* Tabel Inventaris */}
        <BmnInventoryTable
          activeTab={m.activeTab}
          onTabChange={(tab) => { m.setActiveTab(tab); m.setFilterKategori(''); m.setCurrentPage(1); m.setSelectedIds([]); }}
          summary={m.summary}
          items={m.items}
          pagination={m.pagination}
          search={m.search}
          onSearchChange={(val) => { m.setSearch(val); m.setCurrentPage(1); m.setSelectedIds([]); }}
          filterKondisi={m.filterKondisi}
          onKondisiChange={(val) => { m.setFilterKondisi(val); m.setCurrentPage(1); m.setSelectedIds([]); }}
          onPageChange={m.setCurrentPage}
          selectedIds={m.selectedIds}
          onSelectionChange={m.setSelectedIds}
          isSuperadmin={isSuperadmin}
          onViewDetail={m.handleOpenDetailModal}
          onOpenTracking={(item) => { m.setSelectedItem(item); m.setIsTrackingModalOpen(true); }}
          onOpenQr={(item) => m.handleOpenBatchQr([item])}
          onOpenBatchQr={() => m.handleOpenBatchQr(m.selectedIds, { fallbackItems: selectedObjects })}
          onEdit={(item) => { m.setEditingItem(item); m.setFormErrors({}); m.setIsFormModalOpen(true); }}
          onDelete={m.handleDeleteBarang}
        />
      </div>

      {/* Modular Modals */}
      <BmnBarangFormModal
        isOpen={m.isFormModalOpen}
        onClose={() => !m.isSubmitting && m.setIsFormModalOpen(false)}
        editingItem={m.editingItem}
        defaultKategori={m.activeTab === 'non_tik' ? 'non_tik' : 'tik'}
        defaultSatker={m.filterSatker || '1800'}
        satuanKerjaList={m.satuanKerjaList}
        isSubmitting={m.isSubmitting}
        errors={m.formErrors}
        onSubmit={m.handleSaveBarang}
      />

      <BmnBarangDetailModal
        isOpen={m.isDetailModalOpen}
        onClose={() => m.setIsDetailModalOpen(false)}
        item={m.selectedItem}
        onOpenTracking={() => m.setIsTrackingModalOpen(true)}
        onDownloadPdf={(jenis) => m.handleDownloadBastPdf(m.selectedItem, jenis)}
      />

      <BmnTrackingModal
        isOpen={m.isTrackingModalOpen}
        onClose={() => !m.isSubmitting && m.setIsTrackingModalOpen(false)}
        item={m.selectedItem}
        isSubmitting={m.isSubmitting}
        onSubmit={(form, file) => m.handleSaveTracking(m.selectedItem.id, form, file)}
      />

      <BmnQrScannerModal
        isOpen={m.isScanModalOpen}
        onClose={() => m.setIsScanModalOpen(false)}
        onOpenTracking={(item) => { m.setSelectedItem(item); m.setIsScanModalOpen(false); m.setIsTrackingModalOpen(true); }}
        onOpenQr={(item) => { m.setIsScanModalOpen(false); m.handleOpenBatchQr([item]); }}
        onDownloadPdf={(item, jenis) => m.handleDownloadBastPdf(item, jenis)}
      />

      <BmnQrLabelModal
        isOpen={m.isQrModalOpen}
        onClose={() => m.setIsQrModalOpen(false)}
        items={m.qrBatchItems}
      />

      <BmnClearanceModal
        isOpen={m.isClearanceModalOpen}
        onClose={() => m.setIsClearanceModalOpen(false)}
      />
    </Layout>
  );
};

export default BmnMonitoring;