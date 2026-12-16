import React from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { jenisColors, bulanNames } from './useRapatKalender';

/**
 * Komponen Grid Kalender Jadwal Rapat
 * Menampilkan kalender bulanan, navigasi tanggal, legend jenis rapat, dan slot rapat
 */
const KalenderGrid = ({
  days,
  bulan,
  tahun,
  isToday,
  getBookingsForDay,
  onPrevMonth,
  onNextMonth,
  onToday,
  onSelectBooking,
  onOpenDayModal,
}) => {
  return (
    <div>
      {/* Calendar Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-5 pb-1">
        <div className="flex items-center gap-2">
          <Button
            onClick={onPrevMonth}
            intent="neutral"
            aria-label="Previous month"
            className="h-9 w-9 p-0 flex items-center justify-center rounded-xl"
            leftIcon={<ChevronLeft size={18} />}
          />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white min-w-[160px] text-center select-none">
            {bulanNames[bulan - 1]} {tahun}
          </h2>
          <Button
            onClick={onNextMonth}
            intent="neutral"
            aria-label="Next month"
            className="h-9 w-9 p-0 flex items-center justify-center rounded-xl"
            leftIcon={<ChevronRight size={18} />}
          />
          <Button
            onClick={onToday}
            leftIcon={<Calendar size={14} />}
            intent="view"
            className="ml-2 h-9 text-xs rounded-xl"
          >
            Hari Ini
          </Button>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Online
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Offline
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 border border-orange-200/60 dark:border-orange-800/60">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            Hybrid
          </span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[720px] grid grid-cols-7 gap-px bg-gray-200 dark:bg-gray-700 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-xs">
          {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day, idx) => (
            <div
              key={day}
              className={`bg-slate-100/90 dark:bg-gray-800 p-2.5 text-center text-xs font-bold uppercase tracking-wider ${
                idx === 0 || idx === 6 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-gray-300'
              }`}
            >
              {day}
            </div>
          ))}
          {days.map((day, index) => {
            const dayBookings = getBookingsForDay(day);
            return (
              <div
                key={index}
                className={`bg-white dark:bg-gray-800 min-h-24 p-1.5 transition-colors ${
                  isToday(day) ? 'bg-blue-50/70 dark:bg-blue-900/20' : ''
                }`}
              >
                {day && (
                  <>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-xs font-bold flex items-center justify-center w-5 h-5 rounded-full ${
                          isToday(day) ? 'bg-primary text-white' : 'text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {day}
                      </span>
                      {dayBookings.length > 0 && (
                        <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                          {dayBookings.length} rapat
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {dayBookings.slice(0, 3).map((booking) => (
                        <div
                          key={booking.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectBooking(booking)}
                          className={`w-full text-left text-xs px-1.5 py-0.5 rounded-lg border truncate font-medium cursor-pointer transition-transform hover:scale-[1.01] ${
                            jenisColors[booking.jenis_rapat] || jenisColors.offline
                          }`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectBooking(booking);
                            }
                          }}
                          title={`${booking.waktu_mulai || ''} ${booking.nama_kegiatan || ''}`}
                        >
                          <span className="font-semibold mr-1">
                            {booking.waktu_mulai ? booking.waktu_mulai.substring(0, 5) : ''}
                          </span>
                          {booking.nama_kegiatan}
                        </div>
                      ))}
                      {dayBookings.length > 3 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenDayModal({ day, bookings: dayBookings });
                          }}
                          className="w-full text-xs text-blue-600 dark:text-blue-400 font-semibold text-center hover:underline cursor-pointer py-0.5 rounded bg-blue-50/60 dark:bg-blue-950/40"
                        >
                          +{dayBookings.length - 3} lagi
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default KalenderGrid;
