import React from 'react';
import { Layers, CheckCircle2, Clock, XCircle } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import Pagination from '../../components/ui/Pagination';
import PageLoading from '../../components/ui/PageLoading';

// Import sub-komponen terpisah (aturan modularitas: < 300 baris per file)
import StandardTable from './components/StandardTable';
import StandardFormModal from './components/StandardFormModal';
import StandardDetailModal from './components/StandardDetailModal';

// Import custom hook yang mengisolasi seluruh logika bisnis & state
import { useStandardPage } from './hooks/useStandardPage';

/**
 * StandardPage Component
 * 
 * Halaman utama bertindak sebagai ORCHESTRATOR.
 * Halaman ini HANYA menyusun layout, menghubungkan state dari Custom Hook,
 * dan mendelegasikan render ke sub-komponen (Table, Toolbar, Modal).
 * 
 * Standar baris kode file ini: 80 - 150 baris.
 */
const StandardPage = () => {
  const {
    // State data tabel, ringkasan & pagination
    items,
    summary,
    loading,
    pagination,
    setPage,

    // Filter & pencarian
    search,
    setSearch,
    filterStatus,
    setFilterStatus,
    filterSatkerId,
    setFilterSatkerId,
    satuanKerjaList,
    user,

    // State modal form & detail
    isFormOpen,
    isDetailOpen,
    selectedItem,
    openCreateModal,
    openEditModal,
    openDetailModal,
    closeModals,

    // Operasi CRUD
    handleSave,
    handleDelete,
    isSubmitting,
  } = useStandardPage();

  // Konfigurasi pill statistik & filter cepat dari summary backend
  const summaryPillItems = [
    { key: 'all', label: 'Semua', count: summary?.total ?? 0, icon: <Layers size={14} />, variant: 'emerald' },
    { key: 'approved', label: 'Disetujui', count: summary?.approved ?? 0, icon: <CheckCircle2 size={14} />, variant: 'teal' },
    { key: 'pending', label: 'Menunggu', count: summary?.pending ?? 0, icon: <Clock size={14} />, variant: 'amber' },
    { key: 'rejected', label: 'Ditolak', count: summary?.rejected ?? 0, icon: <XCircle size={14} />, variant: 'rose' },
  ];

  const handleStatusPillChange = (nextKey) => {
    setFilterStatus(nextKey);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Halaman Standar GAWI */}
      <PageHeader
        title="Template Halaman Standar"
        subtitle="Kelola data entitas dengan standar arsitektur modular GAWI"
        icon={<Layers size={24} />}
        breadcrumbItems={[
          { label: 'Master Data', href: '/master' },
          { label: 'Template Standar' }
        ]}
      />

      {/* 2. Pill Ringkasan Status & Filter Cepat (Wajib di atas TableToolbar) */}
      <SummaryPillTabs
        items={summaryPillItems}
        activeKey={filterStatus || 'all'}
        onChange={handleStatusPillChange}
      />

      {/* 3. Toolbar Standar: Pencarian, Filter Satker, dan Tombol Tambah */}
      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari data berdasarkan nama atau kode..."
        filterSatkerId={filterSatkerId}
        onFilterSatkerChange={setFilterSatkerId}
        satuanKerjaList={satuanKerjaList}
        user={user}
        onAdd={openCreateModal}
        addButtonLabel="Tambah Data"
      />

      {/* 3. Area Konten Tabel dengan Loading State */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-8">
            <PageLoading message="Memuat data..." />
          </div>
        ) : (
          <>
            <StandardTable
              items={items}
              onDetail={openDetailModal}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />

            {/* Pagination Standar */}
            <div className="p-4 border-t border-gray-100 dark:border-gray-700">
              <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                itemsPerPage={pagination.perPage}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>

      {/* 4. Modal Form (Tambah / Edit Data) */}
      <StandardFormModal
        isOpen={isFormOpen}
        onClose={closeModals}
        onSave={handleSave}
        initialData={selectedItem}
        isSubmitting={isSubmitting}
      />

      {/* 5. Modal Detail / Preview */}
      <StandardDetailModal
        isOpen={isDetailOpen}
        onClose={closeModals}
        item={selectedItem}
      />
    </div>
  );
};

export default StandardPage;
