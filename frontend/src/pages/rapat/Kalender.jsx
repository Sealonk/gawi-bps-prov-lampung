import React from 'react';
import { Calendar } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Select from '../../components/ui/Select';
import { useRapatKalender } from './kalender/useRapatKalender';
import KalenderGrid from './kalender/KalenderGrid';
import { KalenderDayModal, KalenderDetailModal } from './kalender/KalenderModals';

/**
 * Halaman Kalender Monitoring Jadwal Rapat
 * Menampilkan kalender visual interaktif jadwal rapat dan detail ruangan / Zoom
 */
const RapatKalender = () => {
  const {
    navigate,
    bulan,
    tahun,
    days,
    loading,
    selectedBooking,
    setSelectedBooking,
    dayModalData,
    setDayModalData,
    filterJenis,
    setFilterJenis,
    filterSatker,
    setFilterSatker,
    satuanKerjaList,
    prevMonth,
    nextMonth,
    today,
    isToday,
    getBookingsForDay,
  } = useRapatKalender();

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Calendar size={22} />}
          title="Kalender Rapat"
          subtitle="Lihat jadwal rapat dalam tampilan kalender."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '#' },
            { label: 'Monitoring', to: '#' },
            { label: 'Kalender', to: '/rapat/monitoring/kalender' },
          ]}
        />

        <Card className="p-5">
          {/* Toolbar Filter */}
          <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Jenis Rapat
                </label>
                <Select
                  value={filterJenis}
                  onChange={(e) => setFilterJenis(e.target.value)}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Jenis</option>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="hybrid">Hybrid</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Satuan Kerja
                </label>
                <Select
                  value={filterSatker}
                  onChange={(e) => setFilterSatker(e.target.value)}
                  className="w-full h-10 text-sm rounded-xl"
                >
                  <option value="">Semua Satuan Kerja</option>
                  {satuanKerjaList.map((sk) => (
                    <option key={sk.kode} value={sk.kode}>{sk.nama}</option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Grid Kalender */}
          <KalenderGrid
            days={days}
            bulan={bulan}
            tahun={tahun}
            isToday={isToday}
            getBookingsForDay={getBookingsForDay}
            onPrevMonth={prevMonth}
            onNextMonth={nextMonth}
            onToday={today}
            onSelectBooking={setSelectedBooking}
            onOpenDayModal={setDayModalData}
          />
        </Card>
      </div>

      {/* Modal Daftar Rapat Harian */}
      <KalenderDayModal
        dayModalData={dayModalData}
        bulan={bulan}
        tahun={tahun}
        onClose={() => setDayModalData(null)}
        onSelectBooking={setSelectedBooking}
      />

      {/* Modal Detail Rapat Terpilih */}
      <KalenderDetailModal
        selectedBooking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onNavigateDetail={(booking) => {
          const slug = booking.slug || booking.id;
          setSelectedBooking(null);
          navigate(`/rapat/booking/view/${slug}`);
        }}
      />
    </Layout>
  );
};

export default RapatKalender;
