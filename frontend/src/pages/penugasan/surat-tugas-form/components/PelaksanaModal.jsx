import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';
import { Check, X } from 'lucide-react';

/**
 * Modal Tambah / Edit Pelaksana Surat Tugas
 * Animasi slide up bottom-to-center (animate-modal-slide-up)
 */
const PelaksanaModal = ({
    isOpen,
    onClose,
    onSave,
    newPelaksana,
    setNewPelaksana,
    pegawaiOptions,
    mitraOptions,
    editingIndex
}) => {
    const handleTypeChange = (e) => {
        const t = e.target.value;
        setNewPelaksana({
            type: t,
            id: '',
            name: '',
            jabatan: '',
            golongan: '',
            pangkat: ''
        });
    };

    const handlePersonSelect = (opt) => {
        if (!opt) {
            setNewPelaksana(prev => ({ ...prev, id: '', name: '', jabatan: '', golongan: '', pangkat: '' }));
            return;
        }
        setNewPelaksana(prev => ({
            ...prev,
            id: opt.value,
            name: opt.label,
            jabatan: opt.jabatan || '',
            golongan: opt.golongan || '',
            pangkat: opt.pangkat || ''
        }));
    };

    const activeOptions = newPelaksana.type === 'pegawai'
        ? pegawaiOptions.map(p => ({
            value: p.nip_baru || p.id,
            label: p.nama_gelar || p.nama || p.name,
            jabatan: p.jabatan,
            golongan: p.golongan,
            pangkat: p.pangkat
        }))
        : mitraOptions.map(m => ({
            value: m.nik_nip || m.id,
            label: m.nama || m.name,
            jabatan: 'Mitra Statistik',
            golongan: '',
            pangkat: ''
        }));

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={editingIndex !== null ? 'Edit Pelaksana' : 'Tambah Pelaksana'}
            className="animate-modal-slide-up"
        >
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Kategori Pelaksana *
                    </label>
                    <Select value={newPelaksana.type} onChange={handleTypeChange}>
                        <option value="pegawai">Organik (Pegawai BPS)</option>
                        <option value="mitra">Mitra Statistik</option>
                    </Select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nama Pelaksana *
                    </label>
                    <SearchableSelect
                        options={activeOptions}
                        value={newPelaksana.id}
                        onChange={(val) => {
                            const found = activeOptions.find(o => String(o.value) === String(val));
                            handlePersonSelect(found);
                        }}
                        placeholder={`Pilih ${newPelaksana.type === 'pegawai' ? 'Pegawai' : 'Mitra'}...`}
                    />
                </div>

                {newPelaksana.type === 'pegawai' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs text-gray-600 dark:text-gray-300">
                        <div>
                            <span className="text-gray-400 block">Jabatan:</span>
                            <span className="font-medium">{newPelaksana.jabatan || '-'}</span>
                        </div>
                        <div>
                            <span className="text-gray-400 block">Golongan:</span>
                            <span className="font-medium">{newPelaksana.golongan || '-'}</span>
                        </div>
                        <div>
                            <span className="text-gray-400 block">Pangkat:</span>
                            <span className="font-medium">{newPelaksana.pangkat || '-'}</span>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <Button type="button" variant="outline" leftIcon={<X size={16} />} onClick={onClose}>
                        Batal
                    </Button>
                    <Button
                        type="button"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        leftIcon={<Check size={16} />}
                        onClick={onSave}
                        disabled={!newPelaksana.id}
                    >
                        {editingIndex !== null ? 'Perbarui' : 'Tambahkan'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

PelaksanaModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired,
    newPelaksana: PropTypes.object.isRequired,
    setNewPelaksana: PropTypes.func.isRequired,
    pegawaiOptions: PropTypes.array.isRequired,
    mitraOptions: PropTypes.array.isRequired,
    editingIndex: PropTypes.number
};

export default PelaksanaModal;
