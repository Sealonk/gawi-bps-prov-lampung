import React from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { JENIS_KEGIATAN } from '../../../services/aktivitasService';

/**
 * Modal formulir tambah atau ubah kegiatan manual pegawai.
 */
const AktivitasFormModal = ({ isOpen, onClose, isEdit, form, saving, onFieldChange, onSubmit }) => (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Ubah Kegiatan' : 'Tambah Kegiatan'} size="md">
        <form onSubmit={onSubmit} className="space-y-3">
            <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Jenis <span className="text-red-500">*</span>
                </label>
                <Select value={form.jenis} onChange={onFieldChange('jenis')}>
                    {JENIS_KEGIATAN.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.label}
                        </option>
                    ))}
                </Select>
            </div>

            <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Judul kegiatan <span className="text-red-500">*</span>
                </label>
                <Input
                    required
                    value={form.judul}
                    onChange={onFieldChange('judul')}
                    placeholder="Mis. Cuti tahunan"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                        Tanggal mulai <span className="text-red-500">*</span>
                    </label>
                    <Input
                        type="date"
                        required
                        value={form.tanggal_mulai}
                        onChange={onFieldChange('tanggal_mulai')}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                        Tanggal selesai <span className="text-red-500">*</span>
                    </label>
                    <Input
                        type="date"
                        required
                        min={form.tanggal_mulai}
                        value={form.tanggal_selesai}
                        onChange={onFieldChange('tanggal_selesai')}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                        Jam mulai
                    </label>
                    <Input type="time" value={form.waktu_mulai} onChange={onFieldChange('waktu_mulai')} />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                        Jam selesai
                    </label>
                    <Input type="time" value={form.waktu_selesai} onChange={onFieldChange('waktu_selesai')} />
                </div>
            </div>

            <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Lokasi
                </label>
                <Input value={form.lokasi} onChange={onFieldChange('lokasi')} placeholder="Opsional" />
            </div>

            <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Keterangan
                </label>
                <textarea
                    className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                    rows={3}
                    value={form.keterangan}
                    onChange={onFieldChange('keterangan')}
                    placeholder="Keterangan tambahan (opsional)"
                />
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
                <Button type="button" variant="secondary" leftIcon={<X size={16} />} onClick={onClose}>
                    Batal
                </Button>
                <Button type="submit" disabled={saving} leftIcon={<Save size={16} />}>
                    {saving ? 'Menyimpan...' : 'Simpan'}
                </Button>
            </div>
        </form>
    </Modal>
);

export default AktivitasFormModal;
