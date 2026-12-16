import React from 'react';
import { FileSpreadsheet, Search, User, Building } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Select from '../../components/ui/Select';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { checkRole } from '../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../constants/roles';
import { useRapatRekapitulasi } from './rekapitulasi/useRapatRekapitulasi';
import RekapSatkerTable from './rekapitulasi/RekapSatkerTable';
import RekapAllSatkerTable from './rekapitulasi/RekapAllSatkerTable';

/**
 * Halaman Rekapitulasi Rapat
 * Menampilkan ringkasan matriks frekuensi rapat per bulan berdasarkan satker & jenis rapat
 */
const Rekapitulasi = () => {
  const {
    user,
    activeTab,
    setActiveTab,
    loading,
    filters,
    setFilters,
    search,
    setSearch,
    yearOptions,
    satkerOptions,
    canSeeAllSatker,
    dataSatker,
    dataAllSatker,
    filteredSatker,
    handleExport,
  } = useRapatRekapitulasi();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<FileSpreadsheet size={22} />}
          title="Rekapitulasi Rapat"
          subtitle="Ringkasan data pelaksanaan rapat pegawai."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '#' },
            { label: 'Monitoring', to: '#' },
            { label: 'Rekapitulasi', to: '/rapat/monitoring/rekapitulasi' },
          ]}
        />

        <Card className="p-5 sm:p-6">
          {/* Toolbar Filter */}
          <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
            <div className="flex flex-col xl:flex-row items-stretch xl:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                    Tahun
                  </label>
                  <Select
                    value={filters.tahun}
                    onChange={(e) => setFilters({ ...filters, tahun: e.target.value })}
                    className="w-full h-10 text-sm rounded-xl"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </Select>
                </div>
                {activeTab === 'satker' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                        Satuan Kerja
                      </label>
                      <Select
                        value={filters.satuan_kerja_kode}
                        onChange={(e) => setFilters({ ...filters, satuan_kerja_kode: e.target.value })}
                        disabled={!checkRole(user, SUPERADMIN_ROLES)}
                        className={`w-full h-10 text-sm rounded-xl ${(!checkRole(user, SUPERADMIN_ROLES) && filters.satuan_kerja_kode) ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed' : ''}`}
                      >
                        <option value="">Semua Satker</option>
                        {satkerOptions.map((opt) => (
                          <option key={opt.kode} value={opt.kode}>{opt.nama}</option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                        Jenis Rapat
                      </label>
                      <Select
                        value={filters.jenis_rapat}
                        onChange={(e) => setFilters({ ...filters, jenis_rapat: e.target.value })}
                        className="w-full h-10 text-sm rounded-xl"
                      >
                        <option value="">Semua Jenis</option>
                        <option value="online">Online</option>
                        <option value="offline">Offline</option>
                        <option value="hybrid">Hybrid</option>
                      </Select>
                    </div>
                  </>
                )}
              </div>

              <div className="shrink-0 pt-1 xl:pt-0">
                <ActionDropdown
                  items={[
                    {
                      key: 'export',
                      label: 'Export Data Excel',
                      icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                      onClick: handleExport,
                    },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Navigasi Tab Segmented & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-5 pb-1">
            <div className="inline-flex p-1 bg-gray-100 dark:bg-gray-800 rounded-xl border border-gray-200/70 dark:border-gray-700/70 shadow-2xs">
              <button
                type="button"
                onClick={() => setActiveTab('satker')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer select-none ${
                  activeTab === 'satker'
                    ? 'bg-white dark:bg-gray-700 text-primary shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Building size={16} className={activeTab === 'satker' ? 'text-primary' : 'text-gray-400'} />
                <span>Satuan Kerja Terkait</span>
              </button>
              {canSeeAllSatker && (
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer select-none ${
                    activeTab === 'all'
                      ? 'bg-white dark:bg-gray-700 text-primary shadow-xs'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <User size={16} className={activeTab === 'all' ? 'text-primary' : 'text-gray-400'} />
                  <span>Semua Satuan Kerja</span>
                </button>
              )}
            </div>

            {activeTab === 'all' && (
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari satuan kerja..."
                  className="w-full h-10 pl-10 pr-4 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all placeholder:text-gray-400 shadow-2xs text-gray-900 dark:text-white"
                />
              </div>
            )}
          </div>

          {/* Matriks Rekapitulasi Sesuai Tab */}
          <div>
            {activeTab === 'satker' ? (
              <RekapSatkerTable dataSatker={dataSatker} filters={filters} />
            ) : (
              <RekapAllSatkerTable filteredSatker={filteredSatker} dataAllSatker={dataAllSatker} />
            )}
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Rekapitulasi;
