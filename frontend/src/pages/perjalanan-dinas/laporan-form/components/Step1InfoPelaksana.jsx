import React from 'react';
import PropTypes from 'prop-types';
import Select from '../../../../components/ui/Select';
import { Info } from 'lucide-react';
import { formatDateRange } from '../../../../lib/dateUtils';

/**
 * Step 1: Informasi Surat Tugas & Pelaksana Tugas
 */
const Step1InfoPelaksana = ({
    mode,
    formData,
    setFormData,
    suratTugasOptions,
    ketuaOptions,
    selectedST,
    pelaksanaChecklist,
    setPelaksanaChecklist,
    handleSTChange,
    getSuratTugasNo,
    isAllNotDeparted
}) => {
    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Surat Tugas <span className="text-red-500">*</span>
                        </label>
                        <Select
                            required
                            disabled={mode === 'edit'}
                            value={formData.surat_tugas_id}
                            onChange={handleSTChange}
                        >
                            {!formData.surat_tugas_id && <option value="">Pilih Surat Tugas</option>}
                            {suratTugasOptions.map(opt => (
                                <option key={opt.id} value={opt.id}>
                                    {getSuratTugasNo(opt)}
                                </option>
                            ))}
                        </Select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Ketua Tim (Pengesahan) <span className="text-red-500">*</span>
                        </label>
                        <Select
                            required
                            value={formData.ketua_tim_nip_baru}
                            onChange={(e) => setFormData(prev => ({ ...prev, ketua_tim_nip_baru: e.target.value }))}
                        >
                            <option value="">Pilih Ketua Tim</option>
                            {ketuaOptions.map(opt => (
                                <option key={opt.id} value={opt.id}>
                                    {opt.timNama ? `${opt.nama} - ${opt.timNama}` : opt.nama}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>

                {selectedST && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-300 mb-3">
                            <Info size={16} />
                            Informasi Surat Tugas
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-gray-500 dark:text-gray-400 text-xs">Nomor Surat Tugas</p>
                                <p className="text-gray-900 dark:text-white font-medium">
                                    {getSuratTugasNo(selectedST)}
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400 text-xs">Tujuan Kegiatan</p>
                                <p className="text-gray-900 dark:text-white font-medium">
                                    {selectedST.tujuan_kegiatan || selectedST.maksud || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400 text-xs">Lokasi</p>
                                <p className="text-gray-900 dark:text-white font-medium">
                                    {selectedST.lokasi_tujuan || selectedST.tujuan || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400 text-xs">Waktu Pelaksanaan</p>
                                <p className="text-gray-900 dark:text-white font-medium">
                                    {formatDateRange(selectedST.tgl_berangkat, selectedST.tgl_pulang)}
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400 text-xs">Sumber Anggaran</p>
                                <p className="text-gray-900 dark:text-white font-medium">
                                    {(() => {
                                        const sumber = selectedST.sumber_anggaran || '';
                                        const kode = selectedST.kode_anggaran || selectedST.kode_anggaran_pok || '';
                                        if (!sumber && !kode) return '-';
                                        if (!kode) return sumber;
                                        if (!sumber) return kode;
                                        return `${sumber} - ${kode}`;
                                    })()}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Pelaksana Tugas & Status Keberangkatan */}
            <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="space-y-1">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        Pelaksana Tugas &amp; Status Keberangkatan
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Tentukan siapa saja yang berangkat melaksanakan perjalanan dinas. Apabila ada pelaksana yang tidak jadi berangkat, berikan catatan alasannya.
                    </p>
                </div>

                {pelaksanaChecklist.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
                        {formData.surat_tugas_id ? 'Memuat pelaksana tugas...' : 'Belum ada pelaksana tugas. Silakan pilih surat tugas terlebih dahulu.'}
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 flex items-center justify-between">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                        checked={pelaksanaChecklist.length > 0 && pelaksanaChecklist.every(p => p.status_kehadiran === 1)}
                                        onChange={(e) => {
                                            const newVal = e.target.checked ? 1 : 0;
                                            setPelaksanaChecklist(prev => prev.map(p => ({ ...p, status_kehadiran: newVal })));
                                        }}
                                    />
                                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                        Pilih Semua (Semua Berangkat)
                                    </span>
                                </label>
                                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                                    {pelaksanaChecklist.filter(p => p.status_kehadiran === 1).length} dari {pelaksanaChecklist.length} Berangkat
                                </span>
                            </div>
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                    <tr>
                                        <th className="w-12 px-4 py-3 text-left font-semibold">No</th>
                                        <th className="px-4 py-3 text-left font-semibold">Nama Pelaksana</th>
                                        <th className="w-28 px-4 py-3 text-left font-semibold">Tipe</th>
                                        <th className="w-44 px-4 py-3 text-center font-semibold">Keberangkatan</th>
                                        <th className="px-4 py-3 text-left font-semibold">Catatan / Alasan (Jika Tidak Berangkat)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {pelaksanaChecklist.map((item, index) => {
                                        const isHadir = item.status_kehadiran === 1;
                                        return (
                                            <tr key={item.id} className={`transition-colors ${isHadir ? 'hover:bg-gray-50 dark:hover:bg-gray-800/50' : 'bg-red-50/30 dark:bg-red-950/10'}`}>
                                                <td className="px-4 py-3 text-gray-500 align-top">
                                                    {`${index + 1}.`}
                                                </td>
                                                <td className="px-4 py-3 text-gray-900 dark:text-white align-top">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-medium">{item.nama}</span>
                                                        {item.is_ketua_tim && (
                                                            <span className="px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 rounded-full">
                                                                Ketua Tim
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300 align-top">
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.tipe === 'Mitra' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'}`}>
                                                        {item.tipe}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center align-top">
                                                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                                            checked={isHadir}
                                                            onChange={(e) => {
                                                                const newVal = e.target.checked ? 1 : 0;
                                                                setPelaksanaChecklist(prev =>
                                                                    prev.map(p => p.id === item.id ? { ...p, status_kehadiran: newVal } : p)
                                                                );
                                                            }}
                                                        />
                                                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isHadir ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'}`}>
                                                            {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                                                        </span>
                                                    </label>
                                                </td>
                                                <td className="px-4 py-3 align-top">
                                                    {!isHadir ? (
                                                        <textarea
                                                            rows={2}
                                                            value={item.alasan || ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setPelaksanaChecklist(prev =>
                                                                    prev.map(p => p.id === item.id ? { ...p, alasan: val } : p)
                                                                );
                                                            }}
                                                            placeholder="Tuliskan alasan tidak berangkat (wajib)..."
                                                            className="w-full px-3 py-1.5 text-xs border border-red-300 dark:border-red-700/60 rounded-lg focus:ring-2 focus:ring-red-400 dark:bg-gray-800 dark:text-white"
                                                        />
                                                    ) : (
                                                        <span className="text-xs text-gray-400 italic">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {isAllNotDeparted && (
                            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-3">
                                <Info className="flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={18} />
                                <div className="space-y-1">
                                    <p className="font-semibold">Semua pelaksana ditandai tidak berangkat (Perjalanan Batal)</p>
                                    <p className="text-xs text-amber-700 dark:text-amber-400">
                                        Karena tidak ada yang berangkat, Anda dapat langsung melompat ke tahap <strong>Konfirmasi Pembatalan</strong> tanpa perlu mengisi Uraian Hasil Kegiatan dan Rincian Biaya.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

Step1InfoPelaksana.propTypes = {
    mode: PropTypes.string,
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    suratTugasOptions: PropTypes.array.isRequired,
    ketuaOptions: PropTypes.array.isRequired,
    selectedST: PropTypes.object,
    pelaksanaChecklist: PropTypes.array.isRequired,
    setPelaksanaChecklist: PropTypes.func.isRequired,
    handleSTChange: PropTypes.func.isRequired,
    getSuratTugasNo: PropTypes.func.isRequired,
    isAllNotDeparted: PropTypes.bool
};

export default Step1InfoPelaksana;
