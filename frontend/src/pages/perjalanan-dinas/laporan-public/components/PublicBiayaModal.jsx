import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import Button from '../../../../components/ui/Button';
import { X, Check } from 'lucide-react';
import { BIAYA_OPTIONS } from '../hooks/useLaporanPublic';

/**
 * PublicBiayaModal Component
 * Modal form rincian biaya riil untuk form publik
 * Dilengkapi animasi slide-up bawah ke tengah (`animate-modal-slide-up`)
 */
const PublicBiayaModal = ({
    isOpen,
    onClose,
    pelaksanaOptions,
    selectedPelaksanaId,
    setSelectedPelaksanaId,
    selectedBiayaType,
    setSelectedBiayaType,
    biayaForm,
    setBiayaForm,
    onSave,
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Tambah Rincian Biaya"
            className="max-w-xl animate-modal-slide-up"
        >
            <div className="space-y-4 text-sm">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nama Pelaksana <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={selectedPelaksanaId}
                        onChange={(e) => setSelectedPelaksanaId(e.target.value)}
                    >
                        <option value="">Pilih Pelaksana</option>
                        {pelaksanaOptions.map(opt => (
                            <option key={opt.id} value={opt.id}>
                                {opt.label}
                            </option>
                        ))}
                    </Select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Jenis Biaya <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={selectedBiayaType}
                        onChange={(e) => {
                            setSelectedBiayaType(e.target.value);
                            setBiayaForm(prev => ({ ...prev, jenis: e.target.value }));
                        }}
                    >
                        <option value="">Pilih Jenis Biaya</option>
                        {BIAYA_OPTIONS.map(opt => (
                            <option key={opt} value={opt}>
                                {opt}
                            </option>
                        ))}
                    </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Jumlah Unit
                        </label>
                        <Input
                            type="number"
                            min="1"
                            value={biayaForm.jumlah}
                            onChange={(e) => {
                                const j = e.target.value;
                                setBiayaForm(prev => ({
                                    ...prev,
                                    jumlah: j,
                                    total: j && prev.satuan ? String(Number(j) * Number(prev.satuan)) : ''
                                }));
                            }}
                            placeholder="Contoh: 1"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Satuan (Rp)
                        </label>
                        <Input
                            type="number"
                            min="0"
                            value={biayaForm.satuan}
                            onChange={(e) => {
                                const s = e.target.value;
                                setBiayaForm(prev => ({
                                    ...prev,
                                    satuan: s,
                                    total: s && prev.jumlah ? String(Number(prev.jumlah) * Number(s)) : ''
                                }));
                            }}
                            placeholder="Rp Satuan"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Total (Rp)
                        </label>
                        <Input
                            type="number"
                            value={biayaForm.total}
                            disabled
                            placeholder="Jumlah x Satuan"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Keterangan Tambahan
                    </label>
                    <Input
                        value={biayaForm.keterangan}
                        onChange={(e) => setBiayaForm(prev => ({ ...prev, keterangan: e.target.value }))}
                        placeholder="Contoh: Tiket pesawat PP Jakarta - Lampung"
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
                        onClick={onSave}
                        leftIcon={<Check size={16} />}
                    >
                        Simpan Biaya
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

PublicBiayaModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    pelaksanaOptions: PropTypes.array.isRequired,
    selectedPelaksanaId: PropTypes.string.isRequired,
    setSelectedPelaksanaId: PropTypes.func.isRequired,
    selectedBiayaType: PropTypes.string.isRequired,
    setSelectedBiayaType: PropTypes.func.isRequired,
    biayaForm: PropTypes.object.isRequired,
    setBiayaForm: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired
};

export default PublicBiayaModal;
