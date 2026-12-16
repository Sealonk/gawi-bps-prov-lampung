import React from 'react';
import Chart from 'react-apexcharts';
import { BarChart2 } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { useDokumenMonitoring } from './monitoring/useDokumenMonitoring';
import DokumenMonitoringFilter from './monitoring/DokumenMonitoringFilter';
import DokumenMonitoringTable from './monitoring/DokumenMonitoringTable';

/**
 * DokumenMonitoring Page Component
 * Visualisasi dan pemantauan arsip dokumen berdasarkan jenis, status, dan timeline bulanan.
 * Direfaktor terstandar (< 100 baris) dengan sub-komponen filter, grafik, dan tabel.
 */
const DokumenMonitoring = () => {
  const {
    colorTheme,
    mode,
    loading,
    filterTahun,
    setFilterTahun,
    filterBulan,
    setFilterBulan,
    filterJenis,
    setFilterJenis,
    filterSatker,
    setFilterSatker,
    satuanKerjaList,
    yearOptions,
    chartType,
    categories,
    chartOptions,
    chartSeries,
    chartTitle,
    filteredDokumens,
    paginatedDokumens,
    tablePage,
    setTablePage,
    totalPages,
    perPage,
    fetchData
  } = useDokumenMonitoring();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<BarChart2 size={22} />}
          title="Monitoring Arsip"
          subtitle="Visualisasi dan pemantauan arsip berdasarkan jenis dan bulan."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Arsip', to: '#' },
            { label: 'Monitoring', to: '/dokumen/monitoring' },
          ]}
        />

        {/* Filter Panel */}
        <DokumenMonitoringFilter
          filterSatker={filterSatker}
          setFilterSatker={setFilterSatker}
          satuanKerjaList={satuanKerjaList}
          filterTahun={filterTahun}
          setFilterTahun={setFilterTahun}
          yearOptions={yearOptions}
          filterBulan={filterBulan}
          setFilterBulan={setFilterBulan}
          onFetch={fetchData}
        />

        {/* Chart Card */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BarChart2 size={18} className="text-primary" />
              {chartTitle}
            </h2>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold border border-primary/20">
              {chartType === 'line' ? 'Heatmap Bulanan' : 'Grafik Batang Kategori'}
            </span>
          </div>
          <div className="h-[450px]">
            <Chart
              key={`${chartType}-${colorTheme}-${mode}`}
              options={chartOptions}
              series={chartSeries}
              type={chartType === 'line' ? 'heatmap' : 'bar'}
              height="100%"
            />
          </div>
        </Card>

        {/* Table Card */}
        <DokumenMonitoringTable
          filteredDokumens={filteredDokumens}
          paginatedDokumens={paginatedDokumens}
          filterJenis={filterJenis}
          setFilterJenis={setFilterJenis}
          categories={categories}
          tablePage={tablePage}
          setTablePage={setTablePage}
          totalPages={totalPages}
          perPage={perPage}
          loading={loading}
        />
      </div>
    </Layout>
  );
};

export default DokumenMonitoring;
