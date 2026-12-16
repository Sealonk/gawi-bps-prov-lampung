import React from 'react';
import PropTypes from 'prop-types';
import { Link2, Copy, Download } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Bagian tabel pelaksana tugas, tombol unduh dokumen PDF, dan tautan laporan publik
 * pada halaman Detail Surat Tugas.
 */
const SuratTugasDetailPelaksana = ({
  pelaksanaList,
  fileSuratTugas,
  publicToken,
  onDownloadPdf
}) => {
  const handleCopyPublicLink = () => {
    const url = `${window.location.origin}/laporan-public/${publicToken}`;
    navigator.clipboard
      .writeText(url)
      .then(() => showAlert.success('Link berhasil disalin!'))
      .catch(() => showAlert.error('Gagal menyalin link'));
  };

  return (
    <>
      <div>
        <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
          Pelaksana Tugas
        </label>
        {pelaksanaList.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200 dark:border-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800 text-sm">
                <tr>
                  <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200 w-12">
                    No
                  </th>
                  <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                    Nama
                  </th>
                  <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                    Status
                  </th>
                  <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                    NIP/NIK
                  </th>
                  <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                    Golongan/Pangkat
                  </th>
                  <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                    Jabatan
                  </th>
                </tr>
              </thead>
              <tbody>
                {pelaksanaList.map((item, index) => (
                  <tr
                    key={item.id || index}
                    className={`bg-white even:bg-gray-50 dark:bg-gray-900 dark:even:bg-gray-800 ${
                      item.status_kehadiran === 0 ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                      {item.name}
                      {item.is_ketua_tim ? ' (Ketua)' : ''}
                    </td>
                    <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                      {item.type}
                    </td>
                    <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                      {item.nipNik}
                    </td>
                    <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                      {item.golonganPangkat}
                    </td>
                    <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                      {item.jabatan}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-gray-500">Belum ada pelaksana</div>
        )}
      </div>

      {fileSuratTugas && (
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
            File Surat Tugas
          </label>
          <Button
            type="button"
            intent="view"
            leftIcon={<Download size={16} />}
            onClick={onDownloadPdf}
          >
            Download File
          </Button>
        </div>
      )}

      {publicToken && (
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
            <span className="flex items-center gap-2">
              <Link2 size={16} />
              Link Akses Laporan Publik
            </span>
          </label>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            Bagikan link ini kepada pelaksana (pegawai/mitra) untuk mengisi laporan.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded border border-gray-200 dark:border-gray-700 break-all text-gray-700 dark:text-gray-300">
              {`${window.location.origin}/laporan-public/${publicToken}`}
            </code>
            <Button
              type="button"
              intent="view"
              leftIcon={<Copy size={16} />}
              onClick={handleCopyPublicLink}
            >
              Salin
            </Button>
          </div>
        </div>
      )}
    </>
  );
};

SuratTugasDetailPelaksana.propTypes = {
  pelaksanaList: PropTypes.array.isRequired,
  fileSuratTugas: PropTypes.any,
  publicToken: PropTypes.string,
  onDownloadPdf: PropTypes.func.isRequired
};

export default SuratTugasDetailPelaksana;
