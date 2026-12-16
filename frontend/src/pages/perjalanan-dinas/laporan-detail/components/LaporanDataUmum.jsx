import React from 'react';
import PropTypes from 'prop-types';
import { formatDateRange } from '../../../../lib/dateUtils';

const getLamaHariLabel = (suratTugas) => {
  if (!suratTugas || !suratTugas.tgl_berangkat) return '-';
  const start = new Date(suratTugas.tgl_berangkat);
  const end = suratTugas.tgl_pulang ? new Date(suratTugas.tgl_pulang) : start;
  const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const diffDays = Math.floor((endTime - startTime) / (1000 * 60 * 60 * 24)) + 1;
  if (!Number.isFinite(diffDays) || diffDays <= 0) return '-';
  return `${formatDateRange(suratTugas.tgl_berangkat, suratTugas.tgl_pulang)} (${diffDays} hari)`;
};

/**
 * Komponen sub-tampilan Data Umum Laporan Perjalanan Dinas
 */
const LaporanDataUmum = ({ laporan, suratTugas }) => {
  const sumberAnggaranLabel = (() => {
    if (!suratTugas) return '-';
    const sumber = suratTugas.sumber_anggaran || '';
    const kode = suratTugas.kode_anggaran || suratTugas.kode_anggaran_pok || '';
    if (!sumber && !kode) return '-';
    if (!kode) return sumber;
    if (!sumber) return kode;
    return `${sumber} - ${kode}`;
  })();

  const pelaksanaLabel = (() => {
    const buildLabel = (source) => {
      const raw = Array.isArray(source?.pelaksanas) && source.pelaksanas.length > 0
        ? source.pelaksanas
        : Array.isArray(source?.pelaksana)
        ? source.pelaksana
        : [];

      const items = raw
        .map((p) => {
          const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
          const sumber = isPegawai ? p.pegawai || {} : p.mitra || {};
          const directName = p.nama || p.nama_gelar || p.name || '';
          const relatedName = sumber.nama_gelar || sumber.nama || '';
          const baseName = (directName || relatedName || '').trim();
          if (!baseName) return null;
          return {
            name: baseName,
            isKetua: !!(p.is_ketua_tim || p.is_ketua)
          };
        })
        .filter(Boolean);

      if (items.length === 0) return '';
      const leaders = items.filter((i) => i.isKetua);
      const members = items.filter((i) => !i.isKetua);
      return [...leaders, ...members].map((item) => (item.isKetua ? `${item.name} (Ketua)` : item.name)).join(', ');
    };

    const fromSuratTugas = suratTugas ? buildLabel(suratTugas) : '';
    if (fromSuratTugas) return fromSuratTugas;
    const fromLaporan = buildLabel(laporan || {});
    if (fromLaporan) return fromLaporan;
    if (Array.isArray(laporan?.pembuat_laporan_nama) && laporan.pembuat_laporan_nama.length > 0) {
      return laporan.pembuat_laporan_nama.join(', ');
    }
    return '-';
  })();

  const ketuaLabel = (() => {
    const rawKetuaTim = laporan.ketua_tim;
    let nama = laporan.ketua_tim_nama || laporan.ketua_nama || '';
    let tim = laporan.ketua_tim_label || '';

    if (!nama && rawKetuaTim && typeof rawKetuaTim === 'object') {
      nama = rawKetuaTim.nama_gelar || rawKetuaTim.nama || '';
    }
    if (!tim && rawKetuaTim && typeof rawKetuaTim === 'string') {
      tim = rawKetuaTim;
    }
    if (!nama && !tim) return '-';

    return (
      <>
        <div>{nama || '-'}</div>
        {tim && <div className="text-xs text-gray-500 dark:text-gray-400">{tim}</div>}
      </>
    );
  })();

  return (
    <div className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Data Umum</h2>
      <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
        <table className="w-full">
          <tbody>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Nomor Surat Tugas
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {suratTugas?.no_surat || suratTugas?.nomor_surat || laporan.nomor_surat_tugas || '-'}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Tujuan
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {suratTugas ? suratTugas.tujuan_kegiatan || suratTugas.maksud || '-' : laporan.tujuan_kegiatan || '-'}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Lokasi
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {suratTugas ? suratTugas.lokasi_tujuan || suratTugas.tujuan || '-' : laporan.lokasi_tujuan || '-'}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Waktu (lama hari)
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {getLamaHariLabel(suratTugas)}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Sumber Anggaran
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">{sumberAnggaranLabel}</td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800 align-top">
                Status Pelaksana
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {Array.isArray(laporan?.pelaksanas) && laporan.pelaksanas.length > 0 ? (
                  <div className="space-y-1.5">
                    {laporan.pelaksanas.map((p, idx) => {
                      const isHadir = Number(p.status_kehadiran) === 1;
                      const alasan =
                        p.alasan_tidak_berangkat ||
                        (typeof p.keterangan === 'object' && p.keterangan?.alasan_tidak_berangkat) ||
                        (typeof p.keterangan === 'string' ? p.keterangan : '');
                      return (
                        <div key={p.id || idx} className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-medium">{p.nama}</span>
                          {p.is_ketua_tim && <span className="text-xs text-primary font-medium">(Ketua)</span>}
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              isHadir
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                            }`}
                          >
                            {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                          </span>
                          {!isHadir && alasan && (
                            <span className="text-xs text-red-600 dark:text-red-400 italic">
                              (Alasan: {alasan})
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  pelaksanaLabel || '-'
                )}
              </td>
            </tr>
            <tr>
              <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Ketua Tim
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">{ketuaLabel}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

LaporanDataUmum.propTypes = {
  laporan: PropTypes.object.isRequired,
  suratTugas: PropTypes.object
};

export default LaporanDataUmum;
