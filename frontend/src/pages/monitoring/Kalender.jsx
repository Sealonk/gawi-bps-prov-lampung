import React from 'react';
import Layout from '../../components/layout/Layout';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

import { useKalender } from './kalender/hooks/useKalender';
import { KalenderGrid } from './kalender/components/KalenderGrid';
import { KalenderDetailModal } from './kalender/components/KalenderDetailModal';

/**
 * Halaman Utama Monitoring Kalender Perjalanan Dinas (Orchestrator).
 * Memenuhi standar modularisasi < 200 baris.
 */
const Kalender = () => {
  const {
    navigate,
    currentDate,
    events,
    loading,
    asOf,
    loadingDetail,
    selectedEvent,
    isModalOpen,
    setIsModalOpen,
    filters,
    setFilters,
    satkerOptions,
    timKerjaOptions,
    fetchEvents,
    handlePrevMonth,
    handleNextMonth,
    handleToday,
    handleEventClick
  } = useKalender();

  const monthYearString = currentDate.toLocaleString('id-ID', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<CalendarIcon size={22} />}
          title="Kalender Monitoring Perjalanan Dinas"
          subtitle="Visualisasi jadwal dan sebaran kegiatan perjalanan dinas pegawai."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Monitoring', to: '#' },
            { label: 'Kalender', to: '/monitoring/kalender' }
          ]}
        />

        {/* Toolbar Kalender & Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrevMonth} leftIcon={<ChevronLeft size={16} />}>
              Bulan Lalu
            </Button>
            <Button variant="outline" size="sm" onClick={handleToday}>
              Bulan Ini
            </Button>
            <Button variant="outline" size="sm" onClick={handleNextMonth} rightIcon={<ChevronRight size={16} />}>
              Bulan Depan
            </Button>
            <span className="font-bold text-base text-text-main ml-2 capitalize">
              {monthYearString}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

            <Button
              variant="outline"
              size="sm"
              onClick={fetchEvents}
              leftIcon={<RefreshCw size={16} />}
              title="Refresh Kalender"
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Grid Kalender */}
        <KalenderGrid
          currentDate={currentDate}
          events={events}
          onEventClick={handleEventClick}
        />
      </div>

      {/* Modal Detail Acara */}
      <KalenderDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedEvent={selectedEvent}
        loadingDetail={loadingDetail}
        onViewSuratTugas={(id) => navigate(`/penugasan/surat-tugas/detail/${id}`)}
      />
    </Layout>
  );
};

export default Kalender;
