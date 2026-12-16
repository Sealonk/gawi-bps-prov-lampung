import React, { useMemo } from 'react';
import { CreditCard, Download, Upload, FileSpreadsheet, Layers, CheckCircle2, XCircle, Users, UserCheck, Building2 } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import TableToolbar from '../../components/ui/TableToolbar';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';

import { useAkunBank } from './akun-bank/hooks/useAkunBank';
import AkunBankTable from './akun-bank/components/AkunBankTable';
import AkunBankFormModal from './akun-bank/components/AkunBankFormModal';

/**
 * Halaman Utama Master Akun Bank (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const AkunBank = () => {
  const {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterTipePemilik,
    setFilterTipePemilik,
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
    canView,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    pegawaiOptions,
    mitraOptions,
    stakeholderOptions,
    loadingPegawai,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
    handleDownloadTemplate,
    handleUploadTemplate,
    handleExportData
  } = useAkunBank();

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
    {
      key: 'pegawai',
      label: 'Pegawai',
      count: summary.pegawai ?? 0,
      icon: <Users size={14} />,
      variant: 'blue',
    },
    {
      key: 'mitra',
      label: 'Mitra',
      count: summary.mitra ?? 0,
      icon: <UserCheck size={14} />,
      variant: 'violet',
    },
    {
      key: 'stakeholder',
      label: 'Stakeholder',
      count: summary.stakeholder ?? 0,
      icon: <Building2 size={14} />,
      variant: 'amber',
    },
  ], [summary, pagination.total]);

  const activePillKey =
    filterStatus === '1'
      ? '1'
      : filterStatus === '0'
      ? '0'
      : String(filterTipePemilik).toLowerCase() === 'pegawai'
      ? 'pegawai'
      : String(filterTipePemilik).toLowerCase() === 'mitra'
      ? 'mitra'
      : String(filterTipePemilik).toLowerCase() === 'stakeholder'
      ? 'stakeholder'
      : 'all';

  const handlePillChange = (key) => {
    if (key === 'all') {
      setFilterStatus('');
      setFilterTipePemilik('');
    } else if (key === '1' || key === '0') {
      setFilterStatus(key);
      setFilterTipePemilik('');
    } else if (key === 'pegawai') {
      setFilterTipePemilik('Pegawai');
      setFilterStatus('');
    } else if (key === 'mitra') {
      setFilterTipePemilik('Mitra');
      setFilterStatus('');
    } else if (key === 'stakeholder') {
      setFilterTipePemilik('Stakeholder');
      setFilterStatus('');
    }
    handlePageChange(1);
  };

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
      fileAccept: '.xlsx, .xls',
      onFileChange: handleUploadTemplate
    },
    canExport && {
      key: 'export',
      label: 'Export Data Excel',
      icon: <FileSpreadsheet size={16} className="text-amber-600" />,
      onClick: handleExportData
    }
  ].filter(Boolean);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<CreditCard size={22} />}
          title="Master Akun Bank"
          subtitle="Kelola data rekening bank pegawai, mitra, dan stakeholder."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Master Data', to: '#' },
            { label: 'Akun Bank', to: '#' }
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={activePillKey}
            onChange={handlePillChange}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            searchPlaceholder="Cari akun bank..."
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList}
            user={user}
            extraFilters={
              <div className="w-full md:w-48">
                <Select
                  value={filterTipePemilik}
                  onChange={(e) => setFilterTipePemilik(e.target.value)}
                >
                  <option value="">Semua Tipe</option>
                  <option value="Pegawai">Pegawai</option>
                  <option value="Mitra">Mitra</option>
                  <option value="Stakeholder">Stakeholder</option>
                </Select>
              </div>
            }
            onAdd={canCreate ? handleAdd : undefined}
            addButtonLabel="Tambah"
            actionDropdownItems={actionDropdownItems}
          />

          <AkunBankTable
            data={data}
            loading={loading}
            sort={sort}
            onSort={handleSort}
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

      <AkunBankFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        modalMode={modalMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        satuanKerjaList={satuanKerjaList}
        pegawaiOptions={pegawaiOptions}
        mitraOptions={mitraOptions}
        stakeholderOptions={stakeholderOptions}
        loadingPegawai={loadingPegawai}
      />
    </Layout>
  );
};

export default AkunBank;
