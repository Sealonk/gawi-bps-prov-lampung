import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { formatDateRange } from '../../../../lib/dateUtils';

/**
 * Ringkasan Surat Tugas & Laporan Rincian Biaya
 */
const RincianBiayaDataUmum = ({ laporan }) => {
  const surat = laporan?.surat_tugas || laporan?.suratTugas || null;
  const pelaksanas = Array.isArray(laporan?.pelaksana)
    ? laporan.pelaksana
    : Array.isArray(laporan?.pelaksanas)
    ? laporan.pelaksanas
    : [];

  let lamaHariText = '';
  if (surat?.tgl_berangkat) {
    const start = new Date(surat.tgl_berangkat);
    const end = surat.tgl_pulang ? new Date(surat.tgl_pulang) : start;
    const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
    const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
    const diffDays = Math.floor((endTime - startTime) / (1000 * 60 * 60 * 24)) + 1;
    if (Number.isFinite(diffDays) && diffDays > 0) {
      lamaHariText = ` (${diffDays} hari)`;
    }
  }

  const pelaksanaNames = pelaksanas.map((p) => p.nama || p.name).filter(Boolean);

  return (
    <div className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
        Ringkasan Surat Tugas &amp; Laporan
      </h2>
      <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
        <table className="w-full text-sm">
          <tbody>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="w-48 px-4 py-2 font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Nomor Surat
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {surat?.no_surat || surat?.nomor_surat || '-'}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="px-4 py-2 font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Tanggal Surat
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {surat?.tgl_surat ? formatDateRange(surat.tgl_surat, surat.tgl_surat) : '-'}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="px-4 py-2 font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Tujuan &amp; Lokasi
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                <div>{surat?.tujuan_kegiatan || laporan?.tujuan_kegiatan || '-'}</div>
                <div className="text-xs text-gray-500 dark:text-gray-300">
                  {surat?.lokasi_tujuan || laporan?.lokasi_tujuan || '-'}
                </div>
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="px-4 py-2 font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Waktu Kegiatan
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {surat?.tgl_berangkat || surat?.tgl_pulang ? (
                  <>
                    {formatDateRange(surat.tgl_berangkat, surat.tgl_pulang)}
                    {lamaHariText && (
                      <span className="ml-1 text-sm text-gray-600 dark:text-gray-300">
                        {lamaHariText}
                      </span>
                    )}
                  </>
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <td className="px-4 py-2 font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Pelaksana
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {pelaksanaNames.length > 0 ? (
                  <ul className="list-disc list-inside space-y-0.5">
                    {pelaksanaNames.map((name, idx) => (
                      <li key={`${name}-${idx}`}>{name}</li>
                    ))}
                  </ul>
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                Laporan
              </td>
              <td className="px-4 py-2 text-gray-900 dark:text-white">
                {laporan?.slug ? (
                  <Link
                    to={`/perjalanan-dinas/laporan/view/${laporan.slug}`}
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm"
                  >
                    Lihat detail laporan
                    <ExternalLink size={16} />
                  </Link>
                ) : (
                  '-'
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

RincianBiayaDataUmum.propTypes = {
  laporan: PropTypes.object
};

export default RincianBiayaDataUmum;
