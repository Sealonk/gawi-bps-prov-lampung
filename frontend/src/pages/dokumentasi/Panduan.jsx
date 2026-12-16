import React, { useState, useMemo } from 'react';
import { BookOpen, Search, Plus, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import ActionDropdown from '../../components/ui/ActionDropdown';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { PANDUAN_MANAGE_ROLES } from '../../constants/roles';
import { usePanduan } from './panduan/usePanduan';
import PanduanList from './panduan/PanduanList';
import PanduanDetailModal from './panduan/PanduanDetailModal';
import PanduanFormModal from './panduan/PanduanFormModal';

/**
 * Halaman Panduan & Dokumen
 * Pusat informasi dan pedoman operasional sistem GAWI
 */
const Panduan = () => {
  const { user } = useAuth();
  const {
    guides,
    filteredGuides,
    loading,
    search,
    setSearch,
    filterCategory,
    setFilterCategory,
    selectedGuide,
    setSelectedGuide,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    fetchGuides,
    handleDownload,
    handleOpenAddModal,
    handleSubmit
  } = usePanduan(user);

  const [filterActive, setFilterActive] = useState('all');

  const canManageGuides = checkRole(user, PANDUAN_MANAGE_ROLES);

  // Hitung ringkasan status aktif panduan (mendukung summary atau fallback lokal)
  const { summaryPillItems, displayedGuides } = useMemo(() => {
    const isGuideActive = (g) => g.is_active === true || g.is_active === 1 || g.is_active === '1';
    const isGuideInactive = (g) => g.is_active === false || g.is_active === 0 || g.is_active === '0';

    const activeCount = guides.filter(isGuideActive).length;
    const inactiveCount = guides.filter(isGuideInactive).length;

    const filtered = filteredGuides.filter((g) => {
      if (filterActive === '1') return isGuideActive(g);
      if (filterActive === '0') return isGuideInactive(g);
      return true;
    });

    const pills = [
      { key: 'all', label: 'Semua', count: guides.length, icon: <BookOpen size={14} />, variant: 'emerald' },
      { key: '1', label: 'Aktif', count: activeCount, icon: <CheckCircle2 size={14} />, variant: 'teal' },
      { key: '0', label: 'Tidak Aktif', count: inactiveCount, icon: <XCircle size={14} />, variant: 'rose' },
    ];

    return { summaryPillItems: pills, displayedGuides: filtered };
  }, [guides, filteredGuides, filterActive]);

  const actionDropdownItems = [
    {
      label: 'Tambah Panduan Baru',
      icon: <Plus size={16} />,
      onClick: handleOpenAddModal,
    },
    {
      label: 'Muat Ulang Panduan',
      icon: <RefreshCw size={16} />,
      onClick: fetchGuides,
    },
    { divider: true },
    {
      label: 'Tampilkan Semua Kategori',
      onClick: () => {
        setFilterCategory('');
        setFilterActive('all');
        setSearch('');
      },
    },
  ];

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<BookOpen size={22} />}
          title="Panduan & Dokumen"
          subtitle="Pusat informasi dan pedoman operasional sistem GAWI."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Pusat Informasi', to: '#' },
            { label: 'Panduan', to: '#' },
          ]}
        />

        {/* Pill Ringkasan Status Panduan */}
        <SummaryPillTabs
          items={summaryPillItems}
          activeKey={filterActive}
          onChange={setFilterActive}
        />

        {/* Toolbar Pencarian & Filter */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row gap-3 flex-1 w-full">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
              <Input
                type="text"
                placeholder="Cari materi panduan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4"
              />
            </div>

            <div className="w-full sm:w-56">
              <Select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">Semua Kategori</option>
                <option value="perjadin">Perjalanan Dinas</option>
                <option value="rapat">Rapat & Ruangan</option>
                <option value="dokumen">Dokumen & Arsip</option>
                <option value="umum">Umum & Akun</option>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full lg:w-auto justify-end shrink-0">
            {canManageGuides && (
              <Button
                onClick={handleOpenAddModal}
                leftIcon={<Plus size={16} />}
              >
                Tambah Panduan
              </Button>
            )}
            <ActionDropdown items={actionDropdownItems} label="Aksi Panduan" />
          </div>
        </div>

        {/* Daftar Panduan */}
        <PanduanList
          loading={loading}
          guides={guides}
          filteredGuides={displayedGuides}
          onSelectGuide={setSelectedGuide}
          onDownloadGuide={handleDownload}
        />
      </div>

      {/* Modal Detail Baca Panduan */}
      <PanduanDetailModal
        selectedGuide={selectedGuide}
        onClose={() => setSelectedGuide(null)}
        onDownload={handleDownload}
      />

      {/* Modal Tambah / Edit Panduan */}
      <PanduanFormModal
        isOpen={isModalOpen}
        modalMode={modalMode}
        formData={formData}
        setFormData={setFormData}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </Layout>
  );
};

export default Panduan;
