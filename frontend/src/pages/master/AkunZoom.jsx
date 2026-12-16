import React, { useMemo } from 'react';
import { Video, Download, Upload, FileSpreadsheet, Layers, CheckCircle2, XCircle } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';

import { useAkunZoom } from './akun-zoom/hooks/useAkunZoom';
import AkunZoomTable from './akun-zoom/components/AkunZoomTable';
import AkunZoomFormModal from './akun-zoom/components/AkunZoomFormModal';
import AkunZoomExportModal from './akun-zoom/components/AkunZoomExportModal';

/**
 * Halaman Utama Master Akun Zoom (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const AkunZoom = () => {
  const {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterStatus,
    setFilterStatus,
    satuanKerjaList,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    rawResponse,
    canCreate,
    canUpdate,
    canDelete,
    canImport,
    canExport,
    isImporting,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    isExportModalOpen,
    setIsExportModalOpen,
    exportColumns,
    setExportColumns,
    handleOpenAdd,
    handleOpenEdit,
    handleOpenView,
    handleDelete,
    handleSubmit,
    handleImportSubmit,
    handleExportSubmit,
    handleDownloadTemplate
  } = useAkunZoom();

  const totalPages = pagination.lastPage || 1;
  const summary = rawResponse?.summary || {};
  const summaryTabs = useMemo(() => [
    {
      key: 'all',
      label: 'Semua',
      count: summary.total ?? pagination.total ?? 0,
      icon: <Layers size={14} />,
      variant: 'emerald',
    },
    {
      key: '1',
      label: 'Aktif',
      count: summary.aktif ?? 0,
      icon: <CheckCircle2 size={14} />,
      variant: 'teal',
    },
    {
      key: '0',
      label: 'Tidak Aktif',
      count: summary.nonaktif ?? summary.tidak_aktif ?? 0,
      icon: <XCircle size={14} />,
      variant: 'rose',
    },
  ], [summary, pagination.total]);

  const actionDropdownItems = [
    canImport && {
      key: 'template',
      label: 'Download Template Excel',
      icon: <Download size={16} className="text-emerald-600" />,
      onClick: handleDownloadTemplate
    },
    canImport && {
      key: 'upload',
      label: 'Upload / Import Data Excel',
      icon: <Upload size={16} className="text-blue-600" />,
      isFileUpload: true,
      fileAccept: '.xlsx, .xls, .csv',
      onFileChange: handleImportSubmit
    },
    canExport && {
      key: 'export',
      label: 'Export Data Excel',
      icon: <FileSpreadsheet size={16} className="text-amber-600" />,
      onClick: () => setIsExportModalOpen(true)
    }
  ].filter(Boolean);

  return (
    <Layout>
      <PageLoading visible={loading || isImporting} />
      <div className="space-y-6">
        <PageHeader
          icon={<Video size={22} />}
          title="Master Akun Zoom"
          subtitle="Kelola data akun Zoom meeting untuk satuan kerja."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Akun Zoom', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterStatus === '' ? 'all' : String(filterStatus)}
            onChange={(key) => {
              setFilterStatus(key === 'all' ? '' : key);
              handlePageChange(1);
            }}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            searchPlaceholder="Cari nama atau email akun..."
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList}
            user={user}
            onAdd={canCreate ? handleOpenAdd : undefined}
            addButtonLabel="Tambah Akun"
            actionDropdownItems={actionDropdownItems}
          />

          <AkunZoomTable
            data={data}
            loading={loading}
            sort={sort}
            onSort={handleSort}
            pagination={pagination}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onView={handleOpenView}
            onEdit={handleOpenEdit}
            onDelete={handleDelete}
          />

          <Pagination
            currentPage={pagination.page}
            totalPages={totalPages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>
      </div>

      <AkunZoomFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        modalMode={modalMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        satuanKerjaList={satuanKerjaList}
      />

      <AkunZoomExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportColumns={exportColumns}
        setExportColumns={setExportColumns}
        onSubmit={handleExportSubmit}
      />
    </Layout>
  );
};

export default AkunZoom;
