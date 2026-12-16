import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { parseLocalDate } from '../../../../lib/dateUtils';
import { FileText, Calendar as CalendarIcon, MapPin, Users, Eye } from 'lucide-react';

export const KalenderDetailModal = ({
  isOpen,
  onClose,
  selectedEvent,
  loadingDetail,
  onViewSuratTugas
}) => {
  if (!selectedEvent) return null;

  const formatTanggal = (value) => {
    if (!value) return '-';
    try {
      const d = parseLocalDate(value);
      if (!d || Number.isNaN(d.getTime())) return value;
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return value;
    }
  };

  const formatWaktuRange = (start, end) => {
    if (!start && !end) return '-';
    try {
      const s = parseLocalDate(start);
      const e = parseLocalDate(end);
      if ((!s || Number.isNaN(s.getTime())) && (!e || Number.isNaN(e.getTime()))) return '-';
      if (s && e && !Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
        const sameDay =
          s.getFullYear() === e.getFullYear() &&
          s.getMonth() === e.getMonth() &&
          s.getDate() === e.getDate();
        if (sameDay) return formatTanggal(start);
        return `${formatTanggal(start)} - ${formatTanggal(end)}`;
      }
      if (s && !Number.isNaN(s.getTime())) return formatTanggal(start);
      return formatTanggal(end);
    } catch {
      return '-';
    }
  };

  const getPelaksanaList = (detail) => {
    if (!detail) return [];
    const pelaksanas = detail.pelaksanas || detail.extendedProps?.pelaksanas || [];
    if (Array.isArray(pelaksanas) && pelaksanas.length > 0) {
      return pelaksanas
        .map((p) => {
          if (!p) return null;
          if (typeof p === 'object') {
            return (
              p.nama_gelar ||
              p.nama ||
              p.pegawai?.nama_gelar ||
              p.pegawai?.nama ||
              p.mitra?.nama ||
              p.mitra?.nama_gelar ||
              p.pegawai_nama ||
              p.mitra_nama ||
              'Tanpa Nama'
            );
          }
          return String(p);
        })
        .filter(Boolean);
    }

    let text = detail.extendedProps?.pelaksana_names || detail.pegawai || '';
    if (text) {
      text = text.replace(/^\(\d+\s*org\)\s*/i, '');
      text = text.replace(/^Pelaksana\s*\(\d+\s*org\)\s*/i, '');
      return [text];
    }
    return [];
  };

  const pelaksanaList = getPelaksanaList(selectedEvent.detail);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Perjalanan Dinas"
      size="lg"
    >
      <div className="space-y-4">
        {loadingDetail ? (
          <div className="flex items-center justify-center p-8">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-sm text-text-muted">Memuat data lengkap...</span>
          </div>
        ) : (
          <>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Tujuan Kegiatan
              </span>
              <p className="font-semibold text-text-main text-base mt-0.5">
                {selectedEvent.detail?.tujuan || selectedEvent.title || '-'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border-light dark:border-border-dark">
              <div>
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <FileText size={14} /> Nomor Surat Tugas
                </span>
                <p className="font-medium text-text-main text-sm mt-0.5">
                  {selectedEvent.detail?.no_surat || '-'}
                </p>
              </div>

              <div>
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <CalendarIcon size={14} /> Tanggal Pelaksanaan
                </span>
                <p className="font-medium text-text-main text-sm mt-0.5">
                  {formatWaktuRange(selectedEvent.detail?.start, selectedEvent.detail?.end)}
                </p>
              </div>

              <div>
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <MapPin size={14} /> Lokasi Tujuan
                </span>
                <p className="font-medium text-text-main text-sm mt-0.5">
                  {selectedEvent.detail?.lokasi || '-'}
                </p>
              </div>

              <div>
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <Users size={14} /> Pelaksana ({pelaksanaList.length} orang)
                </span>
                <div className="mt-1 flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                  {pelaksanaList.length > 0 ? (
                    pelaksanaList.map((nama, idx) => (
                      <span
                        key={idx}
                        className="inline-block px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-text-main text-xs rounded-md border border-border-light dark:border-border-dark"
                      >
                        {nama}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-text-muted italic">Tidak ada nama pelaksana</span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border-light dark:border-border-dark flex justify-between items-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewSuratTugas(selectedEvent.id)}
                leftIcon={<Eye size={16} />}
              >
                Lihat Surat Tugas
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                Tutup
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
