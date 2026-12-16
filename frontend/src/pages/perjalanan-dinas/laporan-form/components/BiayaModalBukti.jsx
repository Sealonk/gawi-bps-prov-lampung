import React from 'react';
import PropTypes from 'prop-types';
import Button from '../../../../components/ui/Button';
import { Upload, X, FileText } from 'lucide-react';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Komponen BiayaModalBukti
 * Mengelola upload file bukti kwitansi riil (PDF) serta tombol generate surat pernyataan
 */
const BiayaModalBukti = ({
    selectedBiayaType,
    biayaForm,
    setBiayaForm,
    getAkunFromSelectedST,
    generatingSuratPernyataan,
    handleGenerateSuratPernyataanTidakMenginapHotel,
    handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas
}) => {
    const handleBiayaFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const file = files[0];
        if (file.type !== 'application/pdf') {
            showAlert.error('File harus berupa PDF');
            e.target.value = '';
            return;
        }
        if (file.size > 1024 * 1024) {
            showAlert.error('Ukuran file maksimal 1MB');
            e.target.value = '';
            return;
        }
        setBiayaForm(prev => ({ ...prev, files: [file] }));
        e.target.value = '';
    };

    const handleRemoveBiayaFile = (index) => {
        setBiayaForm(prev => ({
            ...prev,
            files: (prev.files || []).filter((_, i) => i !== index)
        }));
    };

    return (
        <div className="space-y-2">
            <div className="text-xs text-gray-500 dark:text-gray-400">
                Upload bukti biaya (maks. 1 file PDF, maks. 1MB).
            </div>

            {selectedBiayaType === 'Penginapan 30%' && (
                <div className="flex items-center justify-between gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                    <div className="text-xs text-gray-700 dark:text-gray-300">
                        Generate surat pernyataan tidak menginap di hotel, lalu upload dokumen PDF-nya sebagai bukti.
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleGenerateSuratPernyataanTidakMenginapHotel}
                        leftIcon={<FileText size={16} />}
                        disabled={generatingSuratPernyataan || !biayaForm.keterangan || !biayaForm.keterangan.trim()}
                    >
                        Generate
                    </Button>
                </div>
            )}

            {selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) === '524113' && (
                <div className="flex items-center justify-between gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                    <div className="text-xs text-gray-700 dark:text-gray-300">
                        Generate surat pernyataan tidak menggunakan kendaraan dinas, lalu upload dokumen PDF-nya sebagai bukti.
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas}
                        leftIcon={<FileText size={16} />}
                        disabled={generatingSuratPernyataan}
                    >
                        Generate
                    </Button>
                </div>
            )}

            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleBiayaFileChange}
                    className="hidden"
                    id="modal-bukti-biaya"
                />
                <label
                    htmlFor="modal-bukti-biaya"
                    className="flex flex-col items-center justify-center cursor-pointer hover:text-primary"
                >
                    <Upload size={24} className="mb-2 text-gray-400" />
                    <span className="text-xs text-gray-500">
                        Klik untuk upload bukti kwitansi riil (PDF, maks 1MB)
                    </span>
                </label>
            </div>

            {biayaForm.files && biayaForm.files.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-700 dark:text-gray-200">
                    {biayaForm.files.map((file, index) => (
                        <li key={index} className="flex items-center justify-between gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                            <span className="truncate flex-1 font-medium">{file.name}</span>
                            <Button
                                type="button"
                                intent="delete"
                                aria-label="Hapus file bukti"
                                onClick={() => handleRemoveBiayaFile(index)}
                                leftIcon={<X size={12} />}
                                className="px-2 py-1 text-xs"
                            />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

BiayaModalBukti.propTypes = {
    selectedBiayaType: PropTypes.string.isRequired,
    biayaForm: PropTypes.object.isRequired,
    setBiayaForm: PropTypes.func.isRequired,
    getAkunFromSelectedST: PropTypes.func.isRequired,
    generatingSuratPernyataan: PropTypes.bool,
    handleGenerateSuratPernyataanTidakMenginapHotel: PropTypes.func.isRequired,
    handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas: PropTypes.func.isRequired
};

export default BiayaModalBukti;
