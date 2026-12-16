import React from 'react';
import PropTypes from 'prop-types';
import { formatCurrencyID } from '../../../../lib/dateUtils';
import { Info } from 'lucide-react';

/**
 * Step 4: Review Seluruh Data Laporan Perjalanan Dinas
 */
const Step4ReviewLaporan = ({
    selectedST,
    formData,
    ketuaOptions,
    pelaksanaChecklist,
    biayaItems,
    photos,
    getSuratTugasNo,
    getLamaHariLabel,
    isAllNotDeparted
}) => {
    const ketuaTim = ketuaOptions.find(k => k.id === formData.ketua_tim_nip_baru);

    const renderRichSummary = (value) => {
        if (!value) return '-';
        let parsed;
        try {
            parsed = JSON.parse(value);
        } catch {
            return value;
        }
        const nodes = Array.isArray(parsed) ? parsed : [parsed];

        const renderNode = (node, index) => {
            if (!node) return null;
            if (typeof node.text === 'string') {
                let content = node.text;
                if (!content.trim()) return null;
                if (node.bold) content = <strong>{content}</strong>;
                if (node.italic) content = <em>{content}</em>;
                if (node.underline) content = <u>{content}</u>;
                return <span key={index}>{content}</span>;
            }

            const children = Array.isArray(node.children)
                ? node.children.map((child, idx) => renderNode(child, idx))
                : null;

            if (node.type === 'bulleted-list') return <ul key={index} className="list-disc pl-5 space-y-1">{children}</ul>;
            if (node.type === 'numbered-list') return <ol key={index} className="list-decimal pl-5 space-y-1">{children}</ol>;
            if (node.type === 'list-item') return <li key={index}>{children}</li>;
            return <p key={index} className="mb-1">{children}</p>;
        };

        const rendered = nodes.map((node, index) => renderNode(node, index)).filter(Boolean);
        return rendered.length ? <div className="space-y-1">{rendered}</div> : '-';
    };

    const validPhotos = photos.filter(p => p.file || p.preview);

    return (
        <div className="space-y-6 text-sm">
            {/* Ringkasan Informasi Surat Tugas */}
            <div className="space-y-2">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Informasi Surat Tugas</h3>
                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                    <table className="w-full text-sm">
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            <tr>
                                <td className="w-44 px-4 py-2.5 font-semibold text-gray-500 bg-gray-50 dark:bg-gray-800 dark:text-gray-400">
                                    Nomor Surat Tugas
                                </td>
                                <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">
                                    {getSuratTugasNo(selectedST)}
                                </td>
                            </tr>
                            <tr>
                                <td className="w-44 px-4 py-2.5 font-semibold text-gray-500 bg-gray-50 dark:bg-gray-800 dark:text-gray-400">
                                    Tujuan Kegiatan
                                </td>
                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                    {selectedST?.tujuan_kegiatan || selectedST?.maksud || '-'}
                                </td>
                            </tr>
                            <tr>
                                <td className="w-44 px-4 py-2.5 font-semibold text-gray-500 bg-gray-50 dark:bg-gray-800 dark:text-gray-400">
                                    Lokasi Tujuan
                                </td>
                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                    {selectedST?.lokasi_tujuan || selectedST?.tujuan || '-'}
                                </td>
                            </tr>
                            <tr>
                                <td className="w-44 px-4 py-2.5 font-semibold text-gray-500 bg-gray-50 dark:bg-gray-800 dark:text-gray-400">
                                    Waktu (Lama Hari)
                                </td>
                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                    {getLamaHariLabel()}
                                </td>
                            </tr>
                            <tr>
                                <td className="w-44 px-4 py-2.5 font-semibold text-gray-500 bg-gray-50 dark:bg-gray-800 dark:text-gray-400">
                                    Ketua Tim
                                </td>
                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                    {ketuaTim ? `${ketuaTim.nama} ${ketuaTim.timNama ? `(${ketuaTim.timNama})` : ''}` : '-'}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Status Keberangkatan Pelaksana */}
            <div className="space-y-2">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Status Keberangkatan Pelaksana
                </h3>
                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            <tr>
                                <th className="w-12 px-4 py-2.5 text-left font-semibold">No</th>
                                <th className="px-4 py-2.5 text-left font-semibold">Nama Pelaksana</th>
                                <th className="w-28 px-4 py-2.5 text-left font-semibold">Tipe</th>
                                <th className="w-36 px-4 py-2.5 text-center font-semibold">Status</th>
                                <th className="px-4 py-2.5 text-left font-semibold">Catatan / Alasan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {pelaksanaChecklist.map((item, index) => {
                                const isHadir = Number(item.status_kehadiran) === 1;
                                return (
                                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="px-4 py-2.5 text-gray-500">{`${index + 1}.`}</td>
                                        <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">
                                            {item.nama} {item.is_ketua_tim ? '(Ketua Tim)' : ''}
                                        </td>
                                        <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{item.tipe}</td>
                                        <td className="px-4 py-2.5 text-center">
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isHadir ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'}`}>
                                                {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">
                                            {!isHadir ? (item.alasan || '-') : '-'}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {isAllNotDeparted ? (
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-3">
                    <Info className="flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={18} />
                    <div className="space-y-1">
                        <p className="font-semibold">Konfirmasi Pembatalan Perjalanan Dinas</p>
                        <p className="text-xs text-amber-700 dark:text-amber-400">
                            Seluruh pelaksana ditandai tidak berangkat. Mengirim form ini akan mencatat laporan perjalanan dinas sebagai <strong>Batal Berangkat</strong>.
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    {/* Ringkasan Uraian Hasil Kegiatan */}
                    <div className="space-y-2">
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">Uraian Hasil Kegiatan</h3>
                        <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200">
                            {renderRichSummary(formData.agenda)}
                        </div>
                    </div>

                    {/* Ringkasan Rincian Biaya */}
                    <div className="space-y-2">
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">Rincian Kwitansi Biaya Riil</h3>
                        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                                    <tr>
                                        <th className="px-4 py-2 text-left font-semibold">Pelaksana</th>
                                        <th className="px-4 py-2 text-left font-semibold">Jenis Biaya</th>
                                        <th className="px-4 py-2 text-left font-semibold">Keterangan</th>
                                        <th className="px-4 py-2 text-right font-semibold">Total Biaya</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {biayaItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-3 text-center text-gray-500">
                                                Tidak ada rincian biaya yang dicatat.
                                            </td>
                                        </tr>
                                    ) : (
                                        biayaItems.map(item => (
                                            <tr key={item.id}>
                                                <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.pelaksanaLabel}</td>
                                                <td className="px-4 py-2">{item.jenis}</td>
                                                <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{item.keterangan || '-'}</td>
                                                <td className="px-4 py-2 text-right font-semibold text-gray-900 dark:text-white">
                                                    {formatCurrencyID(Number(item.total || 0))}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Ringkasan Dokumentasi Foto */}
                    {validPhotos.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Dokumentasi Foto Kegiatan</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {validPhotos.map((photo, index) => (
                                    <div key={index} className="space-y-1">
                                        <img
                                            src={photo.preview}
                                            alt={photo.caption || `Foto ${index + 1}`}
                                            className="w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
                                        />
                                        <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{photo.caption || '-'}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

Step4ReviewLaporan.propTypes = {
    selectedST: PropTypes.object,
    formData: PropTypes.object.isRequired,
    ketuaOptions: PropTypes.array.isRequired,
    pelaksanaChecklist: PropTypes.array.isRequired,
    biayaItems: PropTypes.array.isRequired,
    photos: PropTypes.array.isRequired,
    getSuratTugasNo: PropTypes.func.isRequired,
    getLamaHariLabel: PropTypes.func.isRequired,
    isAllNotDeparted: PropTypes.bool
};

export default Step4ReviewLaporan;
