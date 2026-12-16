import React from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import { Table2, User, Building } from 'lucide-react';

import { useMatriks } from './matriks/hooks/useMatriks';
import { MatriksTable } from './matriks/components/MatriksTable';
import { MatriksDetailModal } from './matriks/components/MatriksDetailModal';

/**
 * Halaman Utama Monitoring Matriks Perjalanan Dinas (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const Matriks = () => {
  const {
    activeTab,
    setActiveTab,
    data,
    totals,
    loading,
    asOf,
    pagination,
    setPagination,
    filters,
    setFilters,
    yearOptions,
    search,
    setSearch,
    satkerOptions,
    timKerjaOptions,
    months,
    isModalOpen,
    setIsModalOpen,
    detailData,
    detailLoading,
    selectedCell,
    handleCellClick
  } = useMatriks();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Table2 size={22} />}
          title="Matriks Perjalanan Dinas"
          subtitle="Distribusi dan frekuensi perjalanan dinas per bulan."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Monitoring', to: '#' },
            { label: 'Matriks', to: '/monitoring/matriks' }
          ]}
        />

        {/* Tab Switcher & Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('pegawai')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'pegawai'
                  ? 'bg-white dark:bg-gray-700 text-primary shadow-xs font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <User size={16} /> Per Pegawai
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('satker')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'satker'
                  ? 'bg-white dark:bg-gray-700 text-primary shadow-xs font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Building size={16} /> Per Satuan Kerja
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-48">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={activeTab === 'pegawai' ? 'Cari nama pegawai...' : 'Cari satuan kerja...'}
              />
            </div>

            <div className="w-32">
              <Select
                value={filters.tahun}
                onChange={(e) => setFilters((prev) => ({ ...prev, tahun: e.target.value }))}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-48">
              <Select
                value={filters.satuan_kerja_kode}
                onChange={(e) => setFilters((prev) => ({ ...prev, satuan_kerja_kode: e.target.value }))}
              >
                <option value="">Semua Satuan Kerja</option>
                {satkerOptions.map((s) => (
                  <option key={s.kode} value={s.kode}>
                    {s.nama}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-48">
              <Select
                value={filters.tim_kerja_id}
                onChange={(e) => setFilters((prev) => ({ ...prev, tim_kerja_id: e.target.value }))}
              >
                <option value="">Semua Tim Kerja</option>
                {timKerjaOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        <Card className="p-5">
          <MatriksTable
            data={data}
            totals={totals}
            loading={loading}
            months={months}
            activeTab={activeTab}
            pagination={pagination}
            onCellClick={handleCellClick}
          />

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.lastPage}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          />
        </Card>
      </div>

      <MatriksDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedCell={selectedCell}
        detailLoading={detailLoading}
        detailData={detailData}
      />
    </Layout>
  );
};

export default Matriks;
