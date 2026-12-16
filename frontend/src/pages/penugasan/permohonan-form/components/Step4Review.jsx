import React from 'react';
import PropTypes from 'prop-types';
import Button from '../../../../components/ui/Button';
import { formatDateRange } from '../../../../lib/dateUtils';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';

/**
 * Step 4: Review Ringkasan & Verifikasi
 * Menampilkan ringkasan lengkap data permohonan dan pelaksana sebelum submit/approval
 */
const Step4Review = ({
  formData,
  satuanKerjaOptions,
  pelaksanaList,
  pelaksanaPage,
  setPelaksanaPage,
  pelaksanaPageSize,
  pelaksanaAllOptions,
  tujuanSatkerOptions,
  isReadOnly,
  mode,
  submitting,
  userSatkerId,
  user,
  onBack,
  onApproval,
  navigate,
  getSatkerDisplayName
}) => {
  return (
    <div className="space-y-6">
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          Ringkasan Informasi
        </h3>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Satuan Kerja</dt>
            <dd className="text-gray-900 dark:text-white">
              {satuanKerjaOptions.find((x) => String(x.kode) === String(formData.satuan_kerja_kode))?.nama || '-'}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Judul</dt>
            <dd className="text-gray-900 dark:text-white">{formData.judul || '-'}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Tujuan Kegiatan</dt>
            <dd className="text-gray-900 dark:text-white">{formData.tujuan_kegiatan || '-'}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Output Kegiatan</dt>
            <dd className="text-gray-900 dark:text-white">{formData.output_kegiatan || '-'}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Sumber Anggaran</dt>
            <dd className="text-gray-900 dark:text-white">{formData.sumber_anggaran || '-'}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Kode Anggaran</dt>
            <dd className="text-gray-900 dark:text-white">{formData.kode_anggaran || '-'}</dd>
          </div>
        </dl>
      </div>

      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          Ringkasan Pelaksana
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
            <thead className="bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
              <tr>
                <th className="px-4 py-2 w-10 text-center">No</th>
                <th className="px-4 py-2">Pelaksana</th>
                <th className="px-4 py-2">Lokasi Tujuan</th>
                <th className="px-4 py-2">Waktu</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
              {pelaksanaList.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-4 text-center text-gray-500 dark:text-gray-400 text-sm">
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
                    namaList = item.display_names;
                  } else if (listIds.length > 0) {
                    namaList = listIds.map((id) => {
                      const opt = pelaksanaAllOptions.find((o) => String(o.value) === String(id));
                      if (opt && opt.displayName) return opt.displayName;
                      if (opt && opt.label) {
                        const lb = String(opt.label).indexOf('] ');
                        const rest = lb >= 0 ? String(opt.label).slice(lb + 2).trim() : String(opt.label);
                        return rest;
                      }
                      return String(id || '-');
                    });
                  } else if (item.pelaksana_label) {
                    namaList = String(item.pelaksana_label)
                      .split(',')
                      .map((n) => n.trim())
                      .filter(Boolean);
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
                          <ul className="list-none space-y-0.5 m-0 p-0">
                            {displayList.map((label, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="w-4 inline-flex justify-center items-center text-sm mt-0.5">•</span>
                                <span>{label}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-2 align-top">{tujuanLabel}</td>
                      <td className="px-4 py-2 align-top">{waktuLabel}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

          {pelaksanaList.length > pelaksanaPageSize && (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
              <div>
                Menampilkan {pelaksanaList.length > 0 ? (pelaksanaPage - 1) * pelaksanaPageSize + 1 : 0} sampai{' '}
                {Math.min(pelaksanaPage * pelaksanaPageSize, pelaksanaList.length)} dari {pelaksanaList.length} baris
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={null}
                  disabled={pelaksanaPage === 1}
                  onClick={() => setPelaksanaPage((prev) => Math.max(1, prev - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={null}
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

      {mode === 'verify' && (
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button
            type="button"
            intent="back"
            leftIcon={<ArrowLeft size={18} />}
            disabled={submitting}
            onClick={onBack || (() => navigate('/penugasan/permohonan'))}
          >
            Kembali
          </Button>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              intent="delete"
              leftIcon={<XCircle size={18} />}
              disabled={submitting}
              onClick={() => onApproval('reject')}
            >
              Reject
            </Button>
            <Button
              type="button"
              intent="verify"
              leftIcon={<CheckCircle size={18} />}
              disabled={submitting}
              onClick={() => onApproval('approve')}
            >
              Approve
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

Step4Review.propTypes = {
  formData: PropTypes.object.isRequired,
  satuanKerjaOptions: PropTypes.array.isRequired,
  pelaksanaList: PropTypes.array.isRequired,
  pelaksanaPage: PropTypes.number.isRequired,
  setPelaksanaPage: PropTypes.func.isRequired,
  pelaksanaPageSize: PropTypes.number.isRequired,
  pelaksanaAllOptions: PropTypes.array.isRequired,
  tujuanSatkerOptions: PropTypes.array.isRequired,
  isReadOnly: PropTypes.bool.isRequired,
  mode: PropTypes.string.isRequired,
  submitting: PropTypes.bool.isRequired,
  userSatkerId: PropTypes.string,
  user: PropTypes.object,
  onBack: PropTypes.func,
  onApproval: PropTypes.func.isRequired,
  navigate: PropTypes.func.isRequired,
  getSatkerDisplayName: PropTypes.func.isRequired
};

export default Step4Review;
