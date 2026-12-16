import React from 'react';
import PropTypes from 'prop-types';
import FileUpload from '../../../../components/ui/FileUpload';
import { formatDateRange } from '../../../../lib/dateUtils';
import { FileText, Download } from 'lucide-react';

/**
 * Step 4: Review Data & Upload File E-TTD Surat Tugas
 */
const Step4Review = ({
    formData,
    setFormData,
    satuanKerjaOptions,
    pelaksanaList,
    getFullNoSuratPreview,
    existingFile,
    mode
}) => {
    const satkerObj = satuanKerjaOptions.find(s => String(s.kode) === String(formData.satuan_kerja_kode));
    const satkerName = satkerObj ? `[${satkerObj.kode}] ${satkerObj.nama || satkerObj.nama_satuan_kerja}` : '-';

    return (
        <div className="space-y-6">
            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                    Ringkasan Surat Tugas
                </h4>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Nomor Surat Tugas</dt>
                        <dd className="font-semibold text-primary">{getFullNoSuratPreview()}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Satuan Kerja</dt>
                        <dd className="text-gray-900 dark:text-white">{satkerName}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Judul Kegiatan</dt>
                        <dd className="text-gray-900 dark:text-white">{formData.judul || '-'}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Waktu Penugasan</dt>
                        <dd className="text-gray-900 dark:text-white">
                            {formData.tgl_berangkat && formData.tgl_pulang
                                ? formatDateRange(formData.tgl_berangkat, formData.tgl_pulang)
                                : '-'}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Lokasi Tujuan</dt>
                        <dd className="text-gray-900 dark:text-white">
                            {formData.lokasi_tujuan && formData.lokasi_tujuan.length
                                ? formData.lokasi_tujuan.join(', ')
                                : '-'}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Sumber Anggaran</dt>
                        <dd className="text-gray-900 dark:text-white">
                            {formData.ada_pembebanan === 'ya'
                                ? (formData.kode_anggaran || formData.sumber_anggaran || '-')
                                : 'Tidak ada pembebanan anggaran'}
                        </dd>
                    </div>
                </dl>
            </div>

            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                    Daftar Pelaksana ({pelaksanaList.length} orang)
                </h4>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            <tr>
                                <th className="px-3 py-2 w-10 text-center">No</th>
                                <th className="px-3 py-2">Nama</th>
                                <th className="px-3 py-2">Kategori</th>
                                <th className="px-3 py-2">NIP / NIK</th>
                                <th className="px-3 py-2 text-center">Ketua</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {pelaksanaList.map((p, idx) => (
                                <tr key={idx}>
                                    <td className="px-3 py-2 text-center text-gray-400">{idx + 1}</td>
                                    <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{p.name}</td>
                                    <td className="px-3 py-2">{p.type === 'pegawai' ? 'Organik' : 'Mitra'}</td>
                                    <td className="px-3 py-2 font-mono">{p.nip_nik || p.pegawai_id || p.mitra_id}</td>
                                    <td className="px-3 py-2 text-center">
                                        {p.is_ketua_tim ? <span className="text-amber-500 font-bold">★ Ketua</span> : '-'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/30 dark:bg-gray-800/20">
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-1">
                    Upload Surat Tugas Bertanda Tangan (PDF)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                    Opsional jika surat tugas fisik sudah di-scan / memiliki E-TTD.
                </p>

                {existingFile && (
                    <div className="flex items-center gap-2 p-2.5 mb-3 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg text-xs">
                        <FileText size={16} />
                        <span className="flex-1 truncate">File tersimpan: {existingFile.name}</span>
                    </div>
                )}

                <FileUpload
                    file={formData.file_surat_tugas}
                    onChange={(file) => setFormData(prev => ({ ...prev, file_surat_tugas: file }))}
                    accept=".pdf"
                    maxSize={2}
                    helperText="Maksimal ukuran file: 2 MB (.pdf)"
                />
            </div>
        </div>
    );
};

Step4Review.propTypes = {
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    satuanKerjaOptions: PropTypes.array.isRequired,
    pelaksanaList: PropTypes.array.isRequired,
    getFullNoSuratPreview: PropTypes.func.isRequired,
    existingFile: PropTypes.object,
    mode: PropTypes.string.isRequired
};

export default Step4Review;
