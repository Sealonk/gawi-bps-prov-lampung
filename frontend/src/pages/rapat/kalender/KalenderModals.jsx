import React from 'react';
import { Calendar, Clock, MapPin, Users, Eye, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { formatDateRange } from '../../../lib/dateUtils';
import { getBookingRoomNames } from '../../../utils/rapatRoomHelper';
import { jenisColors, jenisLabels, bulanNames } from './useRapatKalender';

const formatWaktuWIB = (value) => {
  if (!value) return '-';
  const parts = String(value).split(':');
  if (parts.length < 2) return value;
  const hh = String(parts[0]).padStart(2, '0');
  const mm = String(parts[1]).padStart(2, '0');
  return `${hh}.${mm} WIB`;
};

const formatWaktuRangeWIB = (mulai, selesai) => {
  return `${formatWaktuWIB(mulai)} – ${formatWaktuWIB(selesai)}`;
};

const getLokasiLabel = (booking) => {
  if (!booking) return '-';
  if (booking.jenis_rapat === 'online') return '-';
  const roomNames = getBookingRoomNames(booking);
  if (roomNames) return roomNames;
  if (booking.rapat_room && (booking.rapat_room.nama || booking.rapat_room.name)) {
    return booking.rapat_room.nama || booking.rapat_room.name;
  }
  if (booking.room_name) return booking.room_name;
  if (booking.nama_ruangan) return booking.nama_ruangan;
  if (booking.jenis_rapat === 'hybrid') return 'Hybrid';
  return '-';
};

/**
 * Komponen Modal Kalender Rapat
 * Menampilkan modal rincian rapat harian dan modal detail agenda spesifik
 */
export const KalenderDayModal = ({
  dayModalData,
  bulan,
  tahun,
  onClose,
  onSelectBooking,
}) => {
  if (!dayModalData) return null;

  return (
    <Modal
      isOpen={!!dayModalData}
      onClose={onClose}
      title={`Agenda Rapat - ${dayModalData.day} ${bulanNames[bulan - 1]} ${tahun}`}
      size="md"
    >
      <div className="space-y-3">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Terdapat <strong>{dayModalData.bookings.length}</strong> agenda rapat terjadwal pada hari ini:
        </p>
        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
          {dayModalData.bookings.map((booking) => (
            <div
              key={booking.id}
              onClick={() => {
                onSelectBooking(booking);
                onClose();
              }}
              className={`p-3 rounded-xl border cursor-pointer transition-all hover:shadow-xs flex items-start justify-between gap-3 ${
                jenisColors[booking.jenis_rapat] || jenisColors.offline
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm truncate">{booking.nama_kegiatan}</div>
                <div className="text-xs opacity-90 mt-1 flex flex-wrap items-center gap-2">
                  <span>{formatWaktuRangeWIB(booking.waktu_mulai, booking.waktu_selesai)}</span>
                  {getLokasiLabel(booking) !== '-' && (
                    <>
                      <span>•</span>
                      <span>{getLokasiLabel(booking)}</span>
                    </>
                  )}
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold uppercase px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                {jenisLabels[booking.jenis_rapat]}
              </span>
            </div>
          ))}
        </div>
        <div className="pt-2 flex justify-end">
          <Button
            variant="outline"
            onClick={onClose}
            className="text-xs h-9"
            leftIcon={<X size={15} />}
          >
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export const KalenderDetailModal = ({
  selectedBooking,
  onClose,
  onNavigateDetail,
}) => {
  if (!selectedBooking) return null;

  return (
    <Modal
      isOpen={!!selectedBooking}
      onClose={onClose}
      title="Detail Rapat"
      size="md"
    >
      <div className="space-y-4">
        <div>
          <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
            {selectedBooking.nama_kegiatan}
          </h3>
          <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${jenisColors[selectedBooking.jenis_rapat]}`}>
            {jenisLabels[selectedBooking.jenis_rapat]}
          </span>
        </div>
        <div className="space-y-2.5 text-sm bg-slate-50 dark:bg-gray-800/60 p-3.5 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-blue-500 shrink-0" />
            <span className="font-medium text-gray-800 dark:text-gray-200">
              {formatDateRange(selectedBooking.tanggal, selectedBooking.tanggal_selesai || selectedBooking.tanggal)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-amber-500 shrink-0" />
            <span className="text-gray-700 dark:text-gray-300">
              {formatWaktuRangeWIB(selectedBooking.waktu_mulai, selectedBooking.waktu_selesai)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={16} className="text-rose-500 shrink-0" />
            <span className="text-gray-700 dark:text-gray-300">
              {getLokasiLabel(selectedBooking)}
            </span>
          </div>
          {selectedBooking.jumlah_peserta && (
            <div className="flex items-center gap-2">
              <Users size={16} className="text-indigo-500 shrink-0" />
              <span className="text-gray-700 dark:text-gray-300">
                {selectedBooking.jumlah_peserta} peserta
              </span>
            </div>
          )}
        </div>
        {selectedBooking.penanggung_jawab && (
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Penanggung Jawab</label>
            <p className="text-gray-900 dark:text-white text-sm font-medium mt-0.5">{selectedBooking.penanggung_jawab}</p>
          </div>
        )}
        <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="text-xs h-9"
            leftIcon={<X size={15} />}
          >
            Tutup
          </Button>
          <Button
            type="button"
            intent="view"
            leftIcon={<Eye size={16} />}
            onClick={() => onNavigateDetail(selectedBooking)}
            className="text-xs h-9"
          >
            Lihat Detail
          </Button>
        </div>
      </div>
    </Modal>
  );
};
