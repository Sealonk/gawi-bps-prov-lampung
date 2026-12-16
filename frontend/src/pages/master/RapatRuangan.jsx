import React, { useMemo } from 'react';
import { DoorOpen, Download, Upload, Layers, CheckCircle2, XCircle } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';

import { useRapatRuangan } from './rapat-ruangan/hooks/useRapatRuangan';
import RapatRuanganTable from './rapat-ruangan/components/RapatRuanganTable';
import RapatRuanganFormModal from './rapat-ruangan/components/RapatRuanganFormModal';

/**
 * Halaman Utama Master Ruang Rapat (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const RapatRuangan = () => {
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
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    handleOpenAdd,
    handleOpenEdit,
    handleOpenView,
    handleDelete,
    handleSubmit,
    handleDownloadTemplate,
    handleUploadTemplate
  } = useRapatRuangan();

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
    {
      key: 'template',
      label: 'Download Template Excel',
      icon: <Download size={16} className="text-emerald-600" />,
      onClick: handleDownloadTemplate
    },
    {
      key: 'upload',
      label: 'Upload / Import Data Excel',
      icon: <Upload size={16} className="text-blue-600" />,
      isFileUpload: true,
      fileAccept: '.xlsx, .xls',
      onFileChange: handleUploadTemplate
    }
  ];

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<DoorOpen size={22} />}
          title="Master Ruang Rapat"
          subtitle="Kelola data ruangan rapat satuan kerja."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Ruang Rapat', to: '#' }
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
            searchPlaceholder="Cari nama ruangan..."
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList}
            user={user}
            extraFilters={
              <div className="w-full md:w-40">
                <Select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">Semua Status</option>
                  <option value="1">Aktif</option>
                  <option value="0">Non-Aktif</option>
                </Select>
              </div>
            }
            onAdd={handleOpenAdd}
            addButtonLabel="Tambah Ruangan"
            actionDropdownItems={actionDropdownItems}
          />

          <RapatRuanganTable
            data={data}
            loading={loading}
            sort={sort}
            onSort={handleSort}
            pagination={pagination}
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

      <RapatRuanganFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        modalMode={modalMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        satuanKerjaList={satuanKerjaList}
      />
    </Layout>
  );
};

export default RapatRuangan;
