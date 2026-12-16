import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../../components/ui/Card';
import { FileText, CheckCircle2 } from 'lucide-react';

/**
 * Step 3: Review & Konfirmasi Dokumen Rapat
 */
const Step3ReviewSubmit = ({ files, notulensi, tindakLanjut, statusTindakLanjut }) => {
    return (
        <Card className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Review Kelengkapan Dokumen Rapat
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Pastikan seluruh dokumen berikut sudah diunggah dengan benar sebelum disubmit secara resmi.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 space-y-2">
                    <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <FileText size={16} className="text-primary" />
                        Dokumen Administrasi
                    </div>
                    <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
                        <li>Undangan: {files.undangan ? <span className="text-green-600 font-medium">✓ {files.undangan.name}</span> : <span className="text-amber-600">Belum diunggah</span>}</li>
                        <li>Daftar Hadir: {files.daftar_hadir ? <span className="text-green-600 font-medium">✓ {files.daftar_hadir.name}</span> : <span className="text-amber-600">Belum diunggah</span>}</li>
                        <li>Notulensi PDF: {files.notulensi_file ? <span className="text-green-600 font-medium">✓ {files.notulensi_file.name}</span> : <span className="text-gray-400">Tidak ada file</span>}</li>
                        <li>Dokumentasi Foto: {files.dokumentasi?.length > 0 ? <span className="text-green-600 font-medium">✓ {files.dokumentasi.length} File</span> : <span className="text-gray-400">Tidak ada</span>}</li>
                    </ul>
                </div>

                <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 space-y-2">
                    <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-primary" />
                        Ringkasan Hasil &amp; Tindak Lanjut
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-300">
                        <p>Notulensi Teks: {notulensi ? `${notulensi.slice(0, 80)}...` : '-'}</p>
                        <p className="mt-1">Jumlah Butir TL: {tindakLanjut.length} Rencana Aksi</p>
                        <p className="mt-1">Status Rapat: <strong className="text-primary">{statusTindakLanjut === 'selesai' ? 'Selesai Sepenuhnya' : 'Dalam Proses Tindak Lanjut'}</strong></p>
                    </div>
                </div>
            </div>
        </Card>
    );
};

Step3ReviewSubmit.propTypes = {
    files: PropTypes.object.isRequired,
    notulensi: PropTypes.string,
    tindakLanjut: PropTypes.array.isRequired,
    statusTindakLanjut: PropTypes.string.isRequired
};

export default Step3ReviewSubmit;
