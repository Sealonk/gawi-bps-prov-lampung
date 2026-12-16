import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import Card from '../../../../components/ui/Card';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { parseLocalDate } from '../../../../lib/dateUtils';

const COLOR_SCHEMES = [
  'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
  'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
];

const MAX_VISIBLE_LANES = 4;
const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const getEventColor = (id) => {
  const hash = String(id).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return COLOR_SCHEMES[hash % COLOR_SCHEMES.length];
};

const toDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * Grid Kalender Monitoring Perjalanan Dinas bergaya spanning-bar multi-hari.
 * Menampilkan maks 4 jalur (lane) rapi per baris tanpa scrollbar internal,
 * disertai tombol "+N lainnya" yang membuka daftar lengkap kegiatan hari tersebut.
 */
export const KalenderGrid = ({ currentDate, events, onEventClick }) => {
  const [overflowDay, setOverflowDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const totalRows = Math.ceil((firstDay + totalDays) / 7);
  const todayKey = toDateKey(new Date());

  // Kelompokkan event per tanggal untuk badge jumlah & modal "+N lainnya"
  const eventsByDate = useMemo(() => {
    const map = {};
    events.forEach((evt) => {
      if (!map[evt.date]) map[evt.date] = [];
      map[evt.date].push(evt);
    });
    return map;
  }, [events]);

  // Hitung segmen bar multi-hari untuk lane 0..(MAX_VISIBLE_LANES-1)
  const spanningBars = useMemo(() => {
    const viewStart = new Date(year, month, 1);
    const viewEnd = new Date(year, month + 1, 0);
    const seen = new Map();
    events.forEach((e) => {
      if (!seen.has(e.id)) seen.set(e.id, e);
    });

    const bars = [];
    seen.forEach((master) => {
      if (master.lane >= MAX_VISIBLE_LANES) return;
      const startStr = master.detail?.startDateStr || master.date;
      const endStr = master.detail?.endDateStr || master.date;
      const eventStart = parseLocalDate(startStr);
      const eventEnd = parseLocalDate(endStr);
      if (!eventStart || !eventEnd) return;

      let cursor = new Date(eventStart < viewStart ? viewStart : eventStart);
      const clampEnd = eventEnd > viewEnd ? viewEnd : eventEnd;

      while (cursor <= clampEnd) {
        const segStart = new Date(cursor);
        const segEnd = new Date(cursor);
        while (segEnd.getDay() < 6 && segEnd < clampEnd) {
          segEnd.setDate(segEnd.getDate() + 1);
        }

        const startRow = Math.floor((firstDay + segStart.getDate() - 1) / 7);
        const startCol = segStart.getDay();
        const spanDays = Math.round((segEnd - segStart) / 86400000) + 1;

        const isFirstSeg = segStart.getTime() === (eventStart < viewStart ? viewStart : eventStart).getTime();
        const isLastSeg = segEnd.getTime() === eventEnd.getTime();
        const dayWidthPct = 100 / 7;

        bars.push({
          key: `${master.id}-${toDateKey(segStart)}`,
          master,
          isFirstSeg,
          isLastSeg,
          style: {
            width: `calc(${spanDays * dayWidthPct}% - 8px)`,
            left: `calc(${startCol * dayWidthPct}% + 4px)`,
            top: `calc(${startRow * 10.5}rem + 2.35rem + ${master.lane * 1.55}rem)`,
          },
        });

        cursor = new Date(segEnd);
        cursor.setDate(cursor.getDate() + 1);
      }
    });

    return bars;
  }, [events, year, month, firstDay]);

  const cells = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push({ empty: true, key: `empty-start-${i}` });
  }
  for (let d = 1; d <= totalDays; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayEvents = eventsByDate[key] || [];
    const hiddenCount = dayEvents.filter((e) => e.lane >= MAX_VISIBLE_LANES).length;
    cells.push({ empty: false, day: d, key, dayEvents, hiddenCount, isToday: key === todayKey });
  }
  while (cells.length < totalRows * 7) {
    cells.push({ empty: true, key: `empty-end-${cells.length}` });
  }

  return (
    <>
      <Card className="overflow-hidden border border-gray-200 dark:border-gray-700 p-0">
        <div className="overflow-x-auto">
          <div className="min-w-[840px]">
            {/* Header Hari */}
            <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50/90 dark:border-gray-700 dark:bg-gray-800/80">
              {DAY_NAMES.map((name, idx) => (
                <div
                  key={name}
                  className={`py-2.5 text-center text-xs font-semibold uppercase tracking-wider ${
                    idx === 0
                      ? 'text-red-500'
                      : idx === 6
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {name}
                </div>
              ))}
            </div>

            {/* Grid Tanggal + Overlay Spanning Bars */}
            <div className="relative">
              <div className="grid grid-cols-7">
                {cells.map((cell, idx) => {
                  const isWeekend = idx % 7 === 0 || idx % 7 === 6;
                  if (cell.empty) {
                    return (
                      <div
                        key={cell.key}
                        className="h-[10.5rem] border-b border-r border-gray-200/80 bg-gray-50/60 dark:border-gray-700/80 dark:bg-gray-900/40"
                      />
                    );
                  }

                  return (
                    <div
                      key={cell.key}
                      className={`relative flex h-[10.5rem] flex-col justify-between border-b border-r border-gray-200/80 p-2 transition-colors dark:border-gray-700/80 ${
                        cell.isToday
                          ? 'bg-primary/5 dark:bg-primary/10'
                          : isWeekend
                          ? 'bg-gray-50/40 dark:bg-gray-800/30'
                          : 'bg-white dark:bg-gray-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            cell.isToday
                              ? 'bg-primary text-white shadow-xs'
                              : idx % 7 === 0
                              ? 'text-red-500'
                              : 'text-gray-700 dark:text-gray-200'
                          }`}
                        >
                          {cell.day}
                        </span>
                        {cell.dayEvents.length > 0 && (
                          <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                            {cell.dayEvents.length} keg.
                          </span>
                        )}
                      </div>

                      {cell.hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setOverflowDay(cell)}
                          className="relative z-10 w-fit rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/10 dark:bg-gray-800 dark:hover:bg-primary/20"
                        >
                          +{cell.hiddenCount} lainnya
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Spanning Event Bars */}
              {spanningBars.map(({ key, master, isFirstSeg, isLastSeg, style }) => (
                <div
                  key={key}
                  style={style}
                  onClick={() => onEventClick(master)}
                  title={`${master.pegawai}: ${master.title}`}
                  className={`absolute flex h-[22px] cursor-pointer items-center truncate border px-2 text-[11px] font-medium shadow-2xs transition-all hover:z-20 hover:brightness-95 ${getEventColor(
                    master.id
                  )} ${isFirstSeg ? 'rounded-l-md' : ''} ${isLastSeg ? 'rounded-r-md' : ''}`}
                >
                  {isFirstSeg ? (
                    <span className="truncate">
                      <strong className="font-semibold">{master.pegawai}:</strong> {master.title}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 truncate opacity-85">
                      <span className="text-[10px]">↳</span>
                      <span className="truncate">{master.title || master.pegawai}</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Modal Daftar Lengkap Kegiatan pada Hari yang Padat (+N lainnya) */}
      <Modal
        isOpen={!!overflowDay}
        onClose={() => setOverflowDay(null)}
        title={
          overflowDay
            ? `Daftar Kegiatan — ${parseLocalDate(overflowDay.key).toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}`
            : 'Daftar Kegiatan'
        }
        size="md"
      >
        <div className="space-y-2">
          {(overflowDay?.dayEvents || []).map((evt) => (
            <button
              key={`${evt.id}-${evt.date}`}
              type="button"
              onClick={() => {
                setOverflowDay(null);
                onEventClick(evt);
              }}
              className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-all ${getEventColor(
                evt.id
              )}`}
            >
              <CalendarIcon size={14} className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold">{evt.pegawai}</p>
                <p className="line-clamp-2 opacity-90">{evt.title}</p>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-4 flex justify-end border-t border-gray-100 pt-3 dark:border-gray-700">
          <Button variant="secondary" leftIcon={<X size={15} />} onClick={() => setOverflowDay(null)}>
            Tutup
          </Button>
        </div>
      </Modal>
    </>
  );
};
