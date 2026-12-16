import React from 'react';
import PropTypes from 'prop-types';
import Input from '../../../../components/ui/Input';
import MultiSelect from '../../../../components/ui/MultiSelect';
import Button from '../../../../components/ui/Button';
import { Plus, Edit, Trash2, Star } from 'lucide-react';
import PelaksanaModal from './PelaksanaModal';

/**
 * Step 2: Pelaksana, Lokasi & Waktu
 */
const Step2Pelaksana = ({
    formData,
    setFormData,
    lokasiOptions,
    lokasiLainnya,
    setLokasiLainnya,
    pelaksanaList,
    onOpenModal,
    onEditPelaksana,
    onRemovePelaksana,
    onSetKetua,
    isModalOpen,
    onCloseModal,
    onSaveModal,
    newPelaksana,
    setNewPelaksana,
    pegawaiOptions,
    mitraOptions,
    editingIndex
}) => {
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Lokasi Tujuan *
                    </label>
                    <MultiSelect
                        options={lokasiOptions}
                        value={formData.lokasi_tujuan}
                        onChange={(vals) => setFormData(prev => ({ ...prev, lokasi_tujuan: vals }))}
                        placeholder="Pilih lokasi tujuan..."
                    />
                    {formData.lokasi_tujuan.includes('Lainnya') && (
                        <Input
                            type="text"
                            className="mt-2"
                            placeholder="Sebutkan lokasi tujuan lainnya..."
                            value={lokasiLainnya}
                            onChange={(e) => setLokasiLainnya(e.target.value)}
                        />
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Tanggal Berangkat *
                        </label>
                        <Input
                            type="date"
                            value={formData.tgl_berangkat}
                            onChange={(e) => setFormData(prev => ({ ...prev, tgl_berangkat: e.target.value }))}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Tanggal Pulang *
                        </label>
                        <Input
                            type="date"
                            value={formData.tgl_pulang}
                            onChange={(e) => setFormData(prev => ({ ...prev, tgl_pulang: e.target.value }))}
                            required
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                            Daftar Pelaksana Penugasan *
                        </h4>
                        <p className="text-xs text-gray-500">
                            Pilih minimal satu orang pelaksana. Klik ikon bintang untuk menentukan Ketua Tim.
                        </p>
                    </div>
                    <Button
                        type="button"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        size="sm"
                        leftIcon={<Plus size={16} />}
                        onClick={onOpenModal}
                    >
                        Tambah Pelaksana
                    </Button>
                </div>

                <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs">
                            <tr>
                                <th className="px-4 py-3 w-10 text-center">No</th>
                                <th className="px-4 py-3">Nama Pelaksana</th>
                                <th className="px-4 py-3">Tipe</th>
                                <th className="px-4 py-3">NIP / NIK</th>
                                <th className="px-4 py-3 text-center">Ketua</th>
                                <th className="px-4 py-3 text-center w-24">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {pelaksanaList.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-gray-400 text-xs">
                                        Belum ada pelaksana ditambahkan. Silakan klik "Tambah Pelaksana".
                                    </td>
                                </tr>
                            ) : (
                                pelaksanaList.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                                        <td className="px-4 py-3 text-center text-gray-500">{idx + 1}</td>
                                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                                            {item.name}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                                item.type === 'pegawai'
                                                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                            }`}>
                                                {item.type === 'pegawai' ? 'Organik' : 'Mitra'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-gray-500">
                                            {item.nip_nik || item.pegawai_id || item.mitra_id}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <button
                                                type="button"
                                                onClick={() => onSetKetua(idx)}
                                                className={`p-1 rounded-full transition-colors ${
                                                    item.is_ketua_tim
                                                        ? 'text-amber-500 hover:text-amber-600'
                                                        : 'text-gray-300 hover:text-gray-500'
                                                }`}
                                                title={item.is_ketua_tim ? 'Ketua Tim' : 'Jadikan Ketua Tim'}
                                            >
                                                <Star size={16} fill={item.is_ketua_tim ? 'currentColor' : 'none'} />
                                            </button>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="p-1.5 h-8 w-8"
                                                    leftIcon={<Edit size={14} />}
                                                    onClick={() => onEditPelaksana(idx)}
                                                    title="Edit"
                                                />
                                                <Button
                                                    type="button"
                                                    intent="delete"
                                                    className="p-1.5 h-8 w-8"
                                                    leftIcon={<Trash2 size={14} />}
                                                    onClick={() => onRemovePelaksana(idx)}
                                                    title="Hapus"
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <PelaksanaModal
                isOpen={isModalOpen}
                onClose={onCloseModal}
                onSave={onSaveModal}
                newPelaksana={newPelaksana}
                setNewPelaksana={setNewPelaksana}
                pegawaiOptions={pegawaiOptions}
                mitraOptions={mitraOptions}
                editingIndex={editingIndex}
            />
        </div>
    );
};

Step2Pelaksana.propTypes = {
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    lokasiOptions: PropTypes.array.isRequired,
    lokasiLainnya: PropTypes.string.isRequired,
    setLokasiLainnya: PropTypes.func.isRequired,
    pelaksanaList: PropTypes.array.isRequired,
    onOpenModal: PropTypes.func.isRequired,
    onEditPelaksana: PropTypes.func.isRequired,
    onRemovePelaksana: PropTypes.func.isRequired,
    onSetKetua: PropTypes.func.isRequired,
    isModalOpen: PropTypes.bool.isRequired,
    onCloseModal: PropTypes.func.isRequired,
    onSaveModal: PropTypes.func.isRequired,
    newPelaksana: PropTypes.object.isRequired,
    setNewPelaksana: PropTypes.func.isRequired,
    pegawaiOptions: PropTypes.array.isRequired,
    mitraOptions: PropTypes.array.isRequired,
    editingIndex: PropTypes.number
};

export default Step2Pelaksana;
