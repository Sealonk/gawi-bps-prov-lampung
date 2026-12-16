import React from 'react';
import PropTypes from 'prop-types';
import { formatDateRange } from '../../../../lib/dateUtils';

/**
 * Panel ringkasan informasi permohonan dan daftar pelaksana tugas yang telah disetujui.
 */
const PermohonanPreviewCard = ({ permohonan, pelaksanaGroups }) => {
  const formatBiayaLabel = () => {
    const sumber = (permohonan.sumber_anggaran || '').trim();
    const kode = (permohonan.kode_anggaran || '').trim();
    if (!sumber && !kode) return 'Tidak ada pembebanan';
    return [sumber, kode].filter(Boolean).join(' - ');
  };

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
      <div className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-3">
        Informasi Permohonan
      </div>
      <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Data diambil dari permohonan yang sudah disetujui.
      </div>
      <div className="space-y-4 text-gray-800 dark:text-gray-100">
        <div className="border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
          <table className="w-full">
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              <tr>
                <td className="px-3 py-2 w-32 font-medium text-gray-700 dark:text-gray-200 align-top">
                  Judul
                </td>
                <td className="px-3 py-2 align-top">{permohonan.judul || '-'}</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-200 align-top">
                  Tujuan
                </td>
                <td className="px-3 py-2 align-top">{permohonan.tujuan_kegiatan || '-'}</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-200 align-top">
                  Biaya
                </td>
                <td className="px-3 py-2 align-top">{formatBiayaLabel()}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-2">
          <div className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Pelaksana Tugas
          </div>
          <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300">
                <tr>
                  <th className="px-3 py-2 w-8 text-center">No</th>
                  <th className="px-3 py-2">Pelaksana</th>
                  <th className="px-3 py-2">Lokasi Tujuan</th>
                  <th className="px-3 py-2">Waktu</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
                {pelaksanaGroups.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-3 text-center text-gray-500 dark:text-gray-400">
                      Belum ada pelaksana tercatat.
                    </td>
                  </tr>
                ) : (
                  pelaksanaGroups.map((item, index) => (
                    <tr key={index}>
                      <td className="px-3 py-2 text-center align-top">{index + 1}</td>
                      <td className="px-3 py-2 align-top">{item.pelaksana_label || '-'}</td>
                      <td className="px-3 py-2 align-top">{item.tujuan_lainnya || '-'}</td>
                      <td className="px-3 py-2 align-top">
                        {formatDateRange(item.tgl_berangkat, item.tgl_pulang)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

PermohonanPreviewCard.propTypes = {
  permohonan: PropTypes.object.isRequired,
  pelaksanaGroups: PropTypes.array.isRequired
};

export default PermohonanPreviewCard;
