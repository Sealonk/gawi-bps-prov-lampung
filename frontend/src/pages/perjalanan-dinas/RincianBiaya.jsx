import React, { useMemo, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import {
  Receipt,
  FileSpreadsheet,
  Layers,
  Clock,
  ShieldCheck,
  AlertCircle,
  FileCheck2
} from 'lucide-react';

import { useRincianBiaya } from './rincian-biaya/hooks/useRincianBiaya';
import { RincianBiayaTable } from './rincian-biaya/components/RincianBiayaTable';
import { RincianBiayaModals } from './rincian-biaya/components/RincianBiayaModals';

/**
 * Halaman Utama Rincian Biaya Perjalanan Dinas (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const RincianBiaya = () => {
  const [selectedPelaksanaRow, setSelectedPelaksanaRow] = useState(null);
  const {
    navigate,
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterStatus,
    setFilterStatus,
    satuanKerjaOptions,
    isExportModalOpen,
    setIsExportModalOpen,
    isSpdModalOpen,
    setIsSpdModalOpen,
    isGeneratingPdf,
    pelaksanaOptionsForModal,
    selectedPelaksanaForModal,
    spdFormData,
    setSpdFormData,
    exportColumns,
    setExportColumns,
    data,
    loading,
    search,
    pagination,
    rawResponse,
    handleSearch,
    handlePageChange,
    handleProcessExport,
    handleDownloadKwitansiWord,
    handleOpenSpdModal,
    handlePelaksanaChange,
    handleGeneratePdf
  } = useRincianBiaya();

  const summary = rawResponse?.summary || {};
  const summaryTabs = useMemo(() => [
    {
      key: '',
      label: 'Semua',
      count: summary.total ?? pagination.total ?? 0,
      icon: <Layers size={14} />,
      variant: 'blue',
    },
    {
      key: 'submit',
      label: 'Menunggu Verifikasi',
      count: summary.submit ?? 0,
      icon: <Clock size={14} />,
      variant: 'sky',
    },
    {
      key: 'approve',
      label: 'Disetujui',
      count: summary.approve ?? 0,
      icon: <ShieldCheck size={14} />,
      variant: 'emerald',
    },
    {
      key: 'reject',
      label: 'Perlu Revisi',
      count: summary.reject ?? 0,
      icon: <AlertCircle size={14} />,
      variant: 'rose',
    },
    {
      key: 'finish',
      label: 'Selesai',
      count: summary.finish ?? 0,
      icon: <FileCheck2 size={14} />,
      variant: 'indigo',
    },
  ], [summary, pagination.total]);

  const handleStatusPillChange = (key) => {
    setFilterStatus(key);
    handlePageChange(1);
  };

  const actionDropdownItems = [
    {
      key: 'export',
      label: 'Export Data Excel',
      icon: <FileSpreadsheet size={16} className="text-emerald-600" />,
      onClick: () => setIsExportModalOpen(true)
    }
  ];

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Receipt size={22} />}
          title="Rincian Biaya & Kwitansi"
          subtitle="Kelola rincian perhitungan biaya perjalanan dinas, kwitansi, dan nomor SPD."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Perjalanan Dinas', to: '#' },
            { label: 'Rincian Biaya', to: '/perjalanan-dinas/rincian-biaya' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterStatus}
            onChange={handleStatusPillChange}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            searchPlaceholder="Cari nomor surat atau kegiatan..."
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaOptions}
            user={user}
            actionDropdownItems={actionDropdownItems}
          />

          <RincianBiayaTable
            data={data}
            loading={loading}
            pagination={pagination}
            onNavigateView={(slugOrId) => navigate(`/perjalanan-dinas/rincian-biaya/${slugOrId}`)}
            onNavigateDetail={(slugOrId) => navigate(`/perjalanan-dinas/rincian-biaya/edit/${slugOrId}`)}
            onDownloadWord={handleDownloadKwitansiWord}
            onOpenSpdModal={handleOpenSpdModal}
            onOpenPelaksanaModal={setSelectedPelaksanaRow}
          />

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.lastPage}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>
      </div>

      <RincianBiayaModals
        isExportModalOpen={isExportModalOpen}
        onCloseExport={() => setIsExportModalOpen(false)}
        exportColumns={exportColumns}
        setExportColumns={setExportColumns}
        onProcessExport={handleProcessExport}
        isSpdModalOpen={isSpdModalOpen}
        onCloseSpd={() => setIsSpdModalOpen(false)}
        pelaksanaOptions={pelaksanaOptionsForModal}
        selectedPelaksana={selectedPelaksanaForModal}
        spdFormData={spdFormData}
        setSpdFormData={setSpdFormData}
        onPelaksanaChange={handlePelaksanaChange}
        onGeneratePdf={handleGeneratePdf}
        isGeneratingPdf={isGeneratingPdf}
        selectedPelaksanaRow={selectedPelaksanaRow}
        onClosePelaksanaModal={() => setSelectedPelaksanaRow(null)}
      />
    </Layout>
  );
};

export default RincianBiaya;
