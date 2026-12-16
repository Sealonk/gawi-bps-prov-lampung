import React from 'react';
import { formatDateRange } from '../../lib/dateUtils';
import Button from '../ui/Button';

const PelaksanaTable = ({ items, showActions = false, onEdit, onDelete }) => {
  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
        Ringkasan Pelaksana
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
          <thead className="bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
            <tr>
              <th className="px-4 py-2">Pelaksana</th>
              <th className="px-4 py-2">Lokasi Tujuan</th>
              <th className="px-4 py-2">Waktu</th>
              {showActions && <th className="px-4 py-2 text-center">Aksi</th>}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
            {(!items || items.length === 0) && (
              <tr>
                <td
                  colSpan={showActions ? 4 : 3}
                  className="px-4 py-4 text-center text-gray-500 dark:text-gray-400 text-sm"
                >
                  Belum ada pelaksana ditambahkan.
                </td>
              </tr>
            )}
            {items &&
              items.map((item, index) => {
                const pelaksanaNames = item.pelaksana_label || '';

                const tujuanLabel = item.tujuan_satuan_kerja_nama || item.tujuan_lainnya || '-';

                const waktuLabel =
                  item.tgl_berangkat && item.tgl_pulang
                    ? formatDateRange(item.tgl_berangkat, item.tgl_pulang)
                    : '-';

                return (
                  <tr key={index}>
                    <td className="px-4 py-2 align-top">
                      {pelaksanaNames ? (
                        <ul className="list-disc list-inside space-y-0.5">
                          {pelaksanaNames.split(',').map((name, idx) => (
                            <li key={idx}>{name.trim()}</li>
                          ))}
                        </ul>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-4 py-2 align-top">{tujuanLabel}</td>
                    <td className="px-4 py-2 align-top">{waktuLabel}</td>
                    {showActions && (
                      <td className="px-4 py-2 align-top text-center">
                        <div className="flex items-center justify-center gap-2">
                          {onEdit && (
                            <Button
                              type="button"
                              intent="edit"
                              onClick={() => onEdit(index)}
                            >
                              Edit
                            </Button>
                          )}
                          {onDelete && (
                            <Button
                              type="button"
                              intent="delete"
                              onClick={() => onDelete(index)}
                            >
                              Hapus
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PelaksanaTable;
