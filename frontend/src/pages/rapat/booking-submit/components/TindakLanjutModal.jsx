import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import SearchableSelect from '../../../../components/ui/SearchableSelect';
import { X, Check } from 'lucide-react';

/**
 * TindakLanjutModal Component
 * Modal form tambah / edit butir tindak lanjut rapat
 * Dilengkapi animasi slide-up bawah ke tengah (`animate-modal-slide-up`)
 */
const TindakLanjutModal = ({
    isOpen,
    onClose,
    isEdit,
    form,
    setForm,
    pegawaiOptions,
    onSave,
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? 'Edit Tindak Lanjut' : 'Tambah Tindak Lanjut'}
            className="max-w-lg animate-modal-slide-up"
        >
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Uraian Tindak Lanjut <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        rows={3}
                        value={form.uraian}
                        onChange={(e) => setForm(prev => ({ ...prev, uraian: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Contoh: Menyusun draf pedoman teknis pendataan..."
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Penanggung Jawab (PIC)
                    </label>
                    <SearchableSelect
                        options={pegawaiOptions}
                        value={form.penanggung_jawab_nip_baru}
                        onChange={(val) => setForm(prev => ({ ...prev, penanggung_jawab_nip_baru: val }))}
                        placeholder="Pilih Penanggung Jawab"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Status Awal
                    </label>
                    <select
                        value={form.status}
                        onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                        <option value="draft">Draf</option>
                        <option value="proses">Dalam Proses</option>
                        <option value="selesai">Selesai</option>
                    </select>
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
                        Simpan
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

TindakLanjutModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    isEdit: PropTypes.bool,
    form: PropTypes.object.isRequired,
    setForm: PropTypes.func.isRequired,
    pegawaiOptions: PropTypes.array.isRequired,
    onSave: PropTypes.func.isRequired,
};

export default TindakLanjutModal;
