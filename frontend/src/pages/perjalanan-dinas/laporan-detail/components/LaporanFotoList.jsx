import React from 'react';
import PropTypes from 'prop-types';

/**
 * Komponen sub-tampilan Dokumentasi Foto Laporan Perjalanan Dinas
 */
const LaporanFotoList = ({ photos }) => {
  const activePhotos = photos.filter((p) => p.preview);

  return (
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
        Dokumentasi Foto
      </h3>
      {activePhotos.length === 0 ? (
        <div className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
          Belum ada dokumentasi foto.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activePhotos.map((item, index) => (
            <div
              key={item.id || index}
              className="flex flex-col overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
            >
              <div className="w-full bg-gray-50 dark:bg-gray-800">
                <img
                  src={item.preview}
                  alt={item.caption || `Dokumentasi ${index + 1}`}
                  className="w-full h-56 object-cover"
                />
              </div>
              <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                <p className="text-gray-900 dark:text-white text-center">
                  {item.caption || '-'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

LaporanFotoList.propTypes = {
  photos: PropTypes.array.isRequired
};

export default LaporanFotoList;
