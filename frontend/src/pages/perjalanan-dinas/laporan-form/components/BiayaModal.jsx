import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import Button from '../../../../components/ui/Button';
import { X, Check } from 'lucide-react';
import BiayaModalBukti from './BiayaModalBukti';

/**
 * BiayaModal Component
 * Modal form untuk menambah / mengedit rincian kwitansi biaya riil
 * Dilengkapi animasi slide-up bawah ke tengah (`animate-modal-slide-up`)
 */
const BiayaModal = ({
    isOpen,
    onClose,
    editingBiayaIndex,
    pelaksanaOptions,
    pelaksanaChecklist,
    selectedPelaksanaId,
    setSelectedPelaksanaId,
    selectedBiayaType,
    setSelectedBiayaType,
    biayaForm,
    setBiayaForm,
    getAkunFromSelectedST,
    generatingSuratPernyataan,
    handleGenerateSuratPernyataanTidakMenginapHotel,
    handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas,
    handleSubmitBiaya
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={editingBiayaIndex !== null ? "Edit Rincian Biaya" : "Tambah Rincian Biaya"}
            className="max-w-3xl animate-modal-slide-up"
        >
            <div className="space-y-6 text-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Nama Pelaksana <span className="text-red-500">*</span>
                        </label>
                        {pelaksanaOptions.length === 0 ? (
                            <p className="text-xs text-gray-500">
                                Pelaksana tidak tersedia. Pastikan surat tugas sudah dipilih dan memiliki pelaksana.
                            </p>
                        ) : (
                            <Select
                                value={selectedPelaksanaId}
                                onChange={(e) => setSelectedPelaksanaId(e.target.value)}
                            >
                                <option value="">Pilih Pelaksana</option>
                                {pelaksanaOptions
                                    .filter(opt => {
                                        const check = pelaksanaChecklist.find(c => c.id === opt.id);
                                        return check ? Number(check.status_kehadiran) === 1 : true;
                                    })
                                    .map(opt => (
                                        <option key={opt.id} value={opt.id}>
                                            {opt.label}
                                        </option>
                                    ))}
                            </Select>
                        )}
                    </div>
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Jenis Biaya <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={selectedBiayaType}
                            onChange={(e) => {
                                const value = e.target.value;
                                setSelectedBiayaType(value);
                                setBiayaForm(prev => ({ ...prev, jenis: value }));
                            }}
                        >
                            <option value="">Pilih Jenis Biaya</option>
                            <option value="Tiket Pesawat">Tiket Pesawat</option>
                            <option value="Kapal/Kereta">Kapal/Kereta</option>
                            <option value="E-Toll">E-Toll</option>
                            <option value="Transport/Taksi Bandara">Transport/Taksi Bandara</option>
                            <option value="Penginapan">Penginapan</option>
                            <option value="Penginapan 30%">Penginapan 30%</option>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Jumlah (kali/hari/malam) <span className="text-red-500">*</span>
                        </label>
                        <Input
                            type="number"
                            min="1"
                            value={biayaForm.jumlah}
                            onChange={(e) => {
                                const jumlah = e.target.value;
                                setBiayaForm(prev => {
                                    const j = Number(jumlah) || 0;
                                    const s = Number(prev.satuan) || 0;
                                    return {
                                        ...prev,
                                        jumlah,
                                        total: j && s ? String(j * s) : ''
                                    };
                                });
                            }}
                            placeholder="Contoh: 1"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Satuan (Rp per unit) <span className="text-red-500">*</span>
                        </label>
                        <Input
                            type="number"
                            min="0"
                            value={biayaForm.satuan}
                            onChange={(e) => {
                                const satuan = e.target.value;
                                setBiayaForm(prev => {
                                    const j = Number(prev.jumlah) || 0;
                                    const s = Number(satuan) || 0;
                                    return {
                                        ...prev,
                                        satuan,
                                        total: j && s ? String(j * s) : ''
                                    };
                                });
                            }}
                            placeholder="Rp Satuan"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Total Biaya (Rp)
                        </label>
                        <Input
                            type="number"
                            min="0"
                            value={biayaForm.total}
                            disabled
                            placeholder="Otomatis (Jumlah x Satuan)"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Keterangan
                            {(selectedBiayaType === 'Penginapan 30%' ||
                              (selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) !== '524113')) && (
                              <span className="text-red-500"> *</span>
                            )}
                        </label>
                        <textarea
                            rows={3}
                            value={biayaForm.keterangan}
                            onChange={(e) => setBiayaForm(prev => ({ ...prev, keterangan: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                            placeholder={
                                selectedBiayaType === "Penginapan 30%"
                                    ? "Masukkan alasan, misal: Menginap di rumah dinas / kerabat"
                                    : selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) !== '524113'
                                    ? "Contoh: Rumah - Terminal Kemiling"
                                    : "Tuliskan keterangan rincian biaya (opsional)"
                            }
                        />
                    </div>

                    <BiayaModalBukti
                        selectedBiayaType={selectedBiayaType}
                        biayaForm={biayaForm}
                        setBiayaForm={setBiayaForm}
                        getAkunFromSelectedST={getAkunFromSelectedST}
                        generatingSuratPernyataan={generatingSuratPernyataan}
                        handleGenerateSuratPernyataanTidakMenginapHotel={handleGenerateSuratPernyataanTidakMenginapHotel}
                        handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas={handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas}
                    />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        leftIcon={<X size={16} />}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSubmitBiaya}
                        leftIcon={<Check size={16} />}
                    >
                        Simpan Biaya
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

BiayaModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    editingBiayaIndex: PropTypes.number,
    pelaksanaOptions: PropTypes.array.isRequired,
    pelaksanaChecklist: PropTypes.array.isRequired,
    selectedPelaksanaId: PropTypes.string.isRequired,
    setSelectedPelaksanaId: PropTypes.func.isRequired,
    selectedBiayaType: PropTypes.string.isRequired,
    setSelectedBiayaType: PropTypes.func.isRequired,
    biayaForm: PropTypes.object.isRequired,
    setBiayaForm: PropTypes.func.isRequired,
    getAkunFromSelectedST: PropTypes.func.isRequired,
    generatingSuratPernyataan: PropTypes.bool,
    handleGenerateSuratPernyataanTidakMenginapHotel: PropTypes.func.isRequired,
    handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas: PropTypes.func.isRequired,
    handleSubmitBiaya: PropTypes.func.isRequired
};

export default BiayaModal;
