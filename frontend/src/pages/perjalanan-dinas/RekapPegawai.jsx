import React from 'react';
import { Users } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';

import useRekapPegawai from './rekap-pegawai/hooks/useRekapPegawai';
import RekapPegawaiFilter from './rekap-pegawai/components/RekapPegawaiFilter';
import RekapPegawaiTable from './rekap-pegawai/components/RekapPegawaiTable';
import RekapPegawaiDetailModal from './rekap-pegawai/components/RekapPegawaiDetailModal';

/**
 * Halaman Orchestrator Rekapitulasi Perjalanan Dinas per Pegawai
 */
const RekapPegawai = () => {
  const {
    filters,
    setFilters,
    yearOptions,
    satkerOptions,
    exportLoading,
    handleExport,
    items,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    summary,
    totalPerBulan,
    detailOpen,
    setDetailOpen,
    detailLoading,
    detailItems,
    detailSummary,
    detailContext,
    detailSearch,
    setDetailSearch,
    handleCellClick
  } = useRekapPegawai();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Users size={22} />}
          title="Rekapitulasi Perjalanan Dinas"
          subtitle="Ringkasan realisasi dan kelengkapan dokumen berdasarkan pegawai."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Perjalanan Dinas', to: '#' },
            { label: 'Rekapitulasi', to: '#' },
            { label: 'By Pegawai', to: '#' }
          ]}
        />

        <Card className="p-5 sm:p-6">
          <RekapPegawaiFilter
            search={search}
            handleSearch={handleSearch}
            filters={filters}
            setFilters={setFilters}
            satkerOptions={satkerOptions}
            yearOptions={yearOptions}
            exportLoading={exportLoading}
            handleExport={handleExport}
          />

          <RekapPegawaiTable
            items={items}
            loading={loading}
            pagination={pagination}
            handlePageChange={handlePageChange}
            handleCellClick={handleCellClick}
            totalPerBulan={totalPerBulan}
            summary={summary}
          />
        </Card>

        {/* Modal Detail Nominal Per Pegawai */}
        <RekapPegawaiDetailModal
          open={detailOpen}
          onClose={() => setDetailOpen(false)}
          loading={detailLoading}
          context={detailContext}
          items={detailItems}
          summary={detailSummary}
          search={detailSearch}
          setSearch={setDetailSearch}
        />
      </div>
    </Layout>
  );
};

export default RekapPegawai;
