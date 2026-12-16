import React from 'react';
import PropTypes from 'prop-types';
import { Plus, Edit, Trash2, FileSpreadsheet, Upload, ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { formatDateRange } from '../../../../lib/dateUtils';

/**
 * Step 2: Pelaksana, Lokasi, & Waktu
 * Menampilkan daftar pelaksana penugasan, aksi import Excel, dan template
 */
const Step2Pelaksana = ({
  formData,
  pelaksanaList,
  pelaksanaPage,
  setPelaksanaPage,
  pelaksanaPageSize,
  pelaksanaAllOptions,
  satuanKerjaOptions,
  tujuanSatkerOptions,
  isReadOnly,
  userSatkerId,
  user,
  onOpenModal,
  onEditPelaksana,
  onDeletePelaksana,
  onSetKetua,
  onDownloadTemplate,
  onImportExcel,
  getSatkerDisplayName
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Pelaksana, Lokasi, &amp; Waktu
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Tambahkan daftar pelaksana, lokasi tujuan, dan rentang waktu penugasan.
          </p>
        </div>
        {!isReadOnly && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-gray-400 text-gray-600 hover:bg-gray-50 flex items-center gap-2 px-3 h-10"
              onClick={onDownloadTemplate}
              leftIcon={<FileSpreadsheet size={18} />}
              title="Unduh Template Pelaksana"
            >
              Template
            </Button>
            <div className="relative">
              <input
                type="file"
                className="absolute inset-0 opacity-0 cursor-pointer"
                accept=".xlsx, .xls"
                onChange={onImportExcel}
              />
              <Button
                type="button"
                variant="outline"
                className="border-amber-400 text-amber-600 hover:bg-amber-50 flex items-center gap-2 px-3 h-10"
                leftIcon={<Upload size={18} />}
                title="Import Data Pelaksana"
              >
                Import
              </Button>
            </div>
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2 px-4 h-10"
              onClick={onOpenModal}
              leftIcon={<Plus size={18} />}
            >
              Tambah
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
        <table className="w-full text-left">
          <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300">
            <tr>
              <th className="px-4 py-2 w-10 text-center">No</th>
              <th className="px-4 py-2">Pelaksana</th>
              <th className="px-4 py-2">Lokasi Tujuan</th>
              <th className="px-4 py-2">Waktu</th>
              {!isReadOnly && <th className="px-4 py-2 text-center">Aksi</th>}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
            {pelaksanaList.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-4 text-center text-gray-500 dark:text-gray-400 text-sm"
                >
                  Belum ada pelaksana ditambahkan.
                </td>
              </tr>
            )}
            {pelaksanaList
              .slice((pelaksanaPage - 1) * pelaksanaPageSize, pelaksanaPage * pelaksanaPageSize)
              .map((item, index) => {
                const globalIndex = (pelaksanaPage - 1) * pelaksanaPageSize + index;
                const satkerKode =
                  formData.satuan_kerja_kode ||
                  userSatkerId ||
                  user?.satuan_kerja_kode ||
                  user?.pegawai?.satuan_kerja_kode ||
                  '1800';

                const listIds = [
                  ...(Array.isArray(item.pegawai_ids) ? item.pegawai_ids : []),
                  ...(Array.isArray(item.mitra_ids) ? item.mitra_ids : [])
                ];

                let namaList = [];
                if (Array.isArray(item.display_names) && item.display_names.length > 0) {
                  namaList = item.display_names.filter((n) => String(n || '').trim().length > 0);
                }
                if (namaList.length === 0 && listIds.length > 0) {
                  const fromIds = listIds
                    .map((id) => {
                      const opt = pelaksanaAllOptions.find((o) => String(o.value) === String(id));
                      if (opt && opt.displayName && String(opt.displayName).trim()) return String(opt.displayName).trim();
                      if (opt && opt.label) {
                        const lb = String(opt.label).indexOf('] ');
                        const rest = lb >= 0 ? String(opt.label).slice(lb + 2).trim() : String(opt.label).trim();
                        if (rest.length > 0 && !/^\d+$/.test(rest)) return rest;
                      }
                      return null;
                    })
                    .filter(Boolean);
                  if (fromIds.length > 0) namaList = fromIds;
                }
                if (namaList.length === 0 && item.pelaksana_label) {
                  const fromLabel = String(item.pelaksana_label)
                    .split(',')
                    .map((n) => {
                      const s = String(n || '').trim();
                      if (s.length === 0) return null;
                      const firstComma = s.indexOf(',');
                      return firstComma > 0 ? s.slice(0, firstComma).trim() : s;
                    })
                    .filter((n) => n && !/^\d+$/.test(n));
                  if (fromLabel.length > 0) namaList = fromLabel;
                }

                const displayList = namaList.map((n) => `[${satkerKode}] ${n}`);

                let tujuanLabel = '-';
                if (item.lokasi_tujuan) {
                  tujuanLabel = getSatkerDisplayName(item.lokasi_tujuan) || item.lokasi_tujuan;
                } else if (item.tujuan_satuan_kerja_kode) {
                  const satker =
                    tujuanSatkerOptions.find((x) => String(x.kode) === String(item.tujuan_satuan_kerja_kode)) ||
                    satuanKerjaOptions.find((x) => String(x.kode) === String(item.tujuan_satuan_kerja_kode));
                  if (satker) {
                    tujuanLabel = getSatkerDisplayName(satker) || '-';
                  }
                } else if (item.tujuan_lainnya) {
                  tujuanLabel = getSatkerDisplayName(item.tujuan_lainnya);
                }

                const waktuLabel =
                  item.tgl_berangkat && item.tgl_pulang
                    ? formatDateRange(item.tgl_berangkat, item.tgl_pulang)
                    : '-';

                return (
                  <tr key={globalIndex}>
                    <td className="px-4 py-2 align-top text-center">{globalIndex + 1}</td>
                    <td className="px-4 py-2 align-top">
                      {displayList.length > 0 ? (
                        <ul className="space-y-0.5 list-none m-0 p-0">
                          {displayList.map((label, idx) => {
                            const id = listIds[idx];
                            const isKetuaRow = !!item.is_ketua_tim;
                            const isKetuaPelaksana =
                              isKetuaRow &&
                              item.ketua_pelaksana_id &&
                              id &&
                              String(item.ketua_pelaksana_id) === String(id);
                            return (
                              <li key={id || `${label}-${idx}`} className="flex items-start gap-2">
                                {!isReadOnly && id ? (
                                  <span
                                    onClick={() => onSetKetua(globalIndex, id)}
                                    className={`cursor-pointer select-none transition-colors mt-0.5 inline-flex items-center justify-center w-4 h-4 leading-none text-sm ${
                                      isKetuaPelaksana
                                        ? 'text-amber-500 hover:text-amber-600'
                                        : 'text-gray-700 hover:text-indigo-600'
                                    }`}
                                    title={isKetuaPelaksana ? 'Ketua Tim' : 'Set Ketua Tim'}
                                  >
                                    {isKetuaPelaksana ? '★' : '•'}
                                  </span>
                                ) : (
                                  <span className="text-gray-700 w-4 inline-flex justify-center items-center leading-none text-sm mt-0.5">•</span>
                                )}
                                <span>{label}</span>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-4 py-2 align-top">{tujuanLabel}</td>
                    <td className="px-4 py-2 align-top">{waktuLabel}</td>
                    {!isReadOnly && (
                      <td className="px-4 py-2 align-top">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => onEditPelaksana(globalIndex)}
                            className="h-8 w-8 p-0"
                            leftIcon={<Edit size={14} />}
                            title="Edit"
                          />
                          <Button
                            type="button"
                            intent="delete"
                            onClick={() => onDeletePelaksana(globalIndex)}
                            className="h-8 w-8 p-0"
                            leftIcon={<Trash2 size={14} />}
                            title="Hapus"
                          />
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>

        {pelaksanaList.length > pelaksanaPageSize && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-2 p-3 text-xs text-gray-500 dark:text-gray-400">
            <div>
              Menampilkan {pelaksanaList.length > 0 ? (pelaksanaPage - 1) * pelaksanaPageSize + 1 : 0} sampai{' '}
              {Math.min(pelaksanaPage * pelaksanaPageSize, pelaksanaList.length)} dari {pelaksanaList.length} baris
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                leftIcon={<ChevronLeft size={14} />}
                disabled={pelaksanaPage === 1}
                onClick={() => setPelaksanaPage((prev) => Math.max(1, prev - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                type="button"
                variant="outline"
                rightIcon={<ChevronRight size={14} />}
                disabled={pelaksanaPage * pelaksanaPageSize >= pelaksanaList.length}
                onClick={() => setPelaksanaPage((prev) => prev + 1)}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

Step2Pelaksana.propTypes = {
  formData: PropTypes.object.isRequired,
  pelaksanaList: PropTypes.array.isRequired,
  pelaksanaPage: PropTypes.number.isRequired,
  setPelaksanaPage: PropTypes.func.isRequired,
  pelaksanaPageSize: PropTypes.number.isRequired,
  pelaksanaAllOptions: PropTypes.array.isRequired,
  satuanKerjaOptions: PropTypes.array.isRequired,
  tujuanSatkerOptions: PropTypes.array.isRequired,
  isReadOnly: PropTypes.bool.isRequired,
  userSatkerId: PropTypes.string,
  user: PropTypes.object,
  onOpenModal: PropTypes.func.isRequired,
  onEditPelaksana: PropTypes.func.isRequired,
  onDeletePelaksana: PropTypes.func.isRequired,
  onSetKetua: PropTypes.func.isRequired,
  onDownloadTemplate: PropTypes.func.isRequired,
  onImportExcel: PropTypes.func.isRequired,
  getSatkerDisplayName: PropTypes.func.isRequired
};

export default Step2Pelaksana;
