import React from 'react';
import {
  BarChart3,
  RotateCcw,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { useRapatMonitoring, MONTHS } from './monitoring/useRapatMonitoring';
import MonitoringCharts from './monitoring/MonitoringCharts';
import MonitoringTable from './monitoring/MonitoringTable';

/**
 * Halaman Monitoring & Statistik Rapat
 * Menampilkan visualisasi data rapat dan daftar berkas rapat selesai
 */
const RapatMonitoring = () => {
  const {
    navigate,
    loading,
    chartData,
    period,
    setPeriod,
    filterTahun,
    setFilterTahun,
    filterBulan,
    setFilterBulan,
    yearOptions,
    activeTab,
    tabCounts,
    handleTabChange,
    bookings,
    tableLoading,
    tablePage,
    setTablePage,
    tableTotal,
    perPage,
    downloadingId,
    handleResetFilter,
    handleDownloadAll,
  } = useRapatMonitoring();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<BarChart3 size={22} />}
          title="Statistik Rapat"
          subtitle="Visualisasi data rapat berdasarkan periode waktu."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '#' },
            { label: 'Monitoring', to: '#' },
            { label: 'Statistik', to: '/rapat/monitoring/statistik' },
          ]}
        />

        {/* Toolbar Filter Periode */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Periode
                </label>
                <Select
                  value={period}
                  onChange={(e) => {
                    setPeriod(e.target.value);
                    setTablePage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="daily">Harian</option>
                  <option value="weekly">Pekanan</option>
                  <option value="monthly">Bulanan</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Tahun
                </label>
                <Select
                  value={filterTahun}
                  onChange={(e) => {
                    setFilterTahun(parseInt(e.target.value, 10));
                    setTablePage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Bulan
                </label>
                <Select
                  value={filterBulan}
                  onChange={(e) => {
                    setFilterBulan(e.target.value);
                    setTablePage(1);
                  }}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                onClick={handleResetFilter}
                className="h-10 text-xs rounded-xl"
                leftIcon={<RotateCcw size={15} />}
              >
                Reset Filter
              </Button>
            </div>
          </div>
        </div>

        {/* Komponen Visualisasi Grafik */}
        <MonitoringCharts
          chartData={chartData}
          period={period}
          filterBulan={filterBulan}
        />

        {/* Komponen Tabel Rapat Selesai & Belum Selesai */}
        <MonitoringTable
          activeTab={activeTab}
          tabCounts={tabCounts}
          onTabChange={handleTabChange}
          bookings={bookings}
          tableLoading={tableLoading}
          tablePage={tablePage}
          tableTotal={tableTotal}
          perPage={perPage}
          downloadingId={downloadingId}
          onPageChange={setTablePage}
          onView={(item) => navigate(`/rapat/booking/view/${item.slug || item.id}`)}
          onDownloadAll={handleDownloadAll}
        />
      </div>
    </Layout>
  );
};

export default RapatMonitoring;
