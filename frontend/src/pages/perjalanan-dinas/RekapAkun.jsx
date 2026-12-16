import React from 'react';
import { PieChart } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';

import useRekapAkun from './rekap-akun/hooks/useRekapAkun';
import RekapAkunFilter from './rekap-akun/components/RekapAkunFilter';
import RekapAkunTable from './rekap-akun/components/RekapAkunTable';

/**
 * Halaman Orchestrator Rekapitulasi Perjalanan Dinas per Akun
 */
const RekapAkun = () => {
  const {
    user,
    summary,
    yearOptions,
    filters,
    setFilters,
    tempFilters,
    setTempFilters,
    isAdvancedOpen,
    setIsAdvancedOpen,
    satkerOptions,
    pokData,
    downloadingKodeAkun,
    exportLoading,
    openingFile,
    items,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    programOptions,
    kegiatanOptions,
    outputOptions,
    subOutputOptions,
    komponenOptions,
    subKomponenOptions,
    akunOptions,
    handleOpenAdvanced,
    handleApplyAdvanced,
    handleDownloadZip,
    handleExport,
    openFile,
    openBuktiFile,
    getFileKey
  } = useRekapAkun();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<PieChart size={22} />}
          title="Rekapitulasi Perjalanan Dinas"
          subtitle="Ringkasan realisasi dan kelengkapan dokumen berdasarkan akun."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Perjalanan Dinas', to: '#' },
            { label: 'Rekapitulasi', to: '#' },
            { label: 'By Akun', to: '#' }
          ]}
        />

        <Card className="p-5 sm:p-6">
          <RekapAkunFilter
            user={user}
            search={search}
            handleSearch={handleSearch}
            filters={filters}
            setFilters={setFilters}
            tempFilters={tempFilters}
            setTempFilters={setTempFilters}
            satkerOptions={satkerOptions}
            yearOptions={yearOptions}
            exportLoading={exportLoading}
            handleExport={handleExport}
            isAdvancedOpen={isAdvancedOpen}
            setIsAdvancedOpen={setIsAdvancedOpen}
            handleOpenAdvanced={handleOpenAdvanced}
            handleApplyAdvanced={handleApplyAdvanced}
            pokData={pokData}
            programOptions={programOptions}
            kegiatanOptions={kegiatanOptions}
            outputOptions={outputOptions}
            subOutputOptions={subOutputOptions}
            komponenOptions={komponenOptions}
            subKomponenOptions={subKomponenOptions}
            akunOptions={akunOptions}
          />

          <RekapAkunTable
            items={items}
            loading={loading}
            pagination={pagination}
            handlePageChange={handlePageChange}
            summary={summary}
            downloadingKodeAkun={downloadingKodeAkun}
            handleDownloadZip={handleDownloadZip}
            openFile={openFile}
            openBuktiFile={openBuktiFile}
            openingFile={openingFile}
            getFileKey={getFileKey}
          />
        </Card>
      </div>
    </Layout>
  );
};

export default RekapAkun;
