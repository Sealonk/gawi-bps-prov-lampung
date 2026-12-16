import React, { useMemo } from 'react';
import { Briefcase, Download, Upload, FileSpreadsheet, Layers, CheckCircle2, XCircle } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';

import { useJabatanPerjadin } from './jabatan-perjadin/hooks/useJabatanPerjadin';
import JabatanPerjadinTable from './jabatan-perjadin/components/JabatanPerjadinTable';
import JabatanPerjadinFormModal from './jabatan-perjadin/components/JabatanPerjadinFormModal';

/**
 * Halaman Utama Master Jabatan Perjadin (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const JabatanPerjadin = () => {
  const {
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    filterStatus,
    setFilterStatus,
    rawResponse,
    canCreate,
    canUpdate,
    canDelete,
    canImport,
    canExport,
    canView,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    yearOptions,
    pegawaiOptions,
    satkerOptions,
    loadingOptions,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
    handleDownloadTemplate,
    handleUploadTemplate,
    handleExportData
  } = useJabatanPerjadin();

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
      onFileChange: handleUploadTemplate
    },
    canExport && {
      key: 'export',
      label: 'Export Data CSV',
      icon: <FileSpreadsheet size={16} className="text-amber-600" />,
      onClick: handleExportData
    }
  ].filter(Boolean);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Briefcase size={22} />}
          title="Master Jabatan Perjadin"
          subtitle="Kelola pejabat pembuat komitmen, KPA, dan bendahara perjalanan dinas."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Jabatan Perjadin', to: '#' }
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
            searchPlaceholder="Cari jabatan perjadin..."
            onAdd={canCreate ? handleAdd : undefined}
            addButtonLabel="Tambah Jabatan"
            actionDropdownItems={actionDropdownItems}
          />

          <JabatanPerjadinTable
            data={data}
            loading={loading}
            pagination={pagination}
            canView={canView}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onView={handleView}
            onEdit={handleEdit}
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

      <JabatanPerjadinFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        modalMode={modalMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        yearOptions={yearOptions}
        pegawaiOptions={pegawaiOptions}
        satkerOptions={satkerOptions}
        loadingOptions={loadingOptions}
      />
    </Layout>
  );
};

export default JabatanPerjadin;
