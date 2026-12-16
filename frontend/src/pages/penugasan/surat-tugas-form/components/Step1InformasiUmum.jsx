import React from 'react';
import PropTypes from 'prop-types';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import Button from '../../../../components/ui/Button';
import { Plus, Trash2 } from 'lucide-react';

/**
 * Step 1: Informasi Umum Surat Tugas
 * Mengelola Satker, No Surat, Judul, Tanggal, Tujuan, Output, Menimbang, Mengingat
 */
const Step1InformasiUmum = ({
    formData,
    setFormData,
    satuanKerjaOptions,
    canChooseSatker,
    noSuratMeta,
    getFullNoSuratPreview,
    mengingatItems,
    setMengingatItems
}) => {
    const handleAddMengingat = () => setMengingatItems([...mengingatItems, '']);
    const handleRemoveMengingat = (idx) => {
        const next = [...mengingatItems];
        next.splice(idx, 1);
        setMengingatItems(next.length ? next : ['']);
    };
    const handleMengingatChange = (idx, val) => {
        const next = [...mengingatItems];
        next[idx] = val;
        setMengingatItems(next);
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Satuan Kerja *
                    </label>
                    <Select
                        name="satuan_kerja_kode"
                        value={formData.satuan_kerja_kode}
                        onChange={(e) => setFormData(prev => ({ ...prev, satuan_kerja_kode: e.target.value }))}
                        disabled={!canChooseSatker}
                        required
                    >
                        <option value="">Pilih Satuan Kerja</option>
                        {satuanKerjaOptions.map(satker => (
                            <option key={satker.id || satker.kode} value={satker.kode}>
                                {`[${satker.kode}] ${satker.nama || satker.nama_satuan_kerja}`}
                            </option>
                        ))}
                    </Select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nomor Surat Tugas *
                    </label>
                    <div className="space-y-1">
                        <Input
                            type="text"
                            placeholder="Nomor (contoh: 01)"
                            value={formData.no_surat}
                            onChange={(e) => setFormData(prev => ({ ...prev, no_surat: e.target.value }))}
                            required
                        />
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            Preview: <span className="font-semibold text-primary">{getFullNoSuratPreview()}</span>
                            {noSuratMeta.lastNoSurat && (
                                <span className="ml-2 text-gray-400">(Terakhir: {noSuratMeta.lastNoSurat})</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Judul Surat Tugas / Hal *
                    </label>
                    <Input
                        type="text"
                        placeholder="Contoh: Pengawasan Lapangan SAKERNAS Agustus 2026"
                        value={formData.judul}
                        onChange={(e) => setFormData(prev => ({ ...prev, judul: e.target.value }))}
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Tanggal Surat *
                    </label>
                    <Input
                        type="date"
                        value={formData.tgl_surat}
                        onChange={(e) => setFormData(prev => ({ ...prev, tgl_surat: e.target.value }))}
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Tahun Anggaran *
                    </label>
                    <Input
                        type="number"
                        value={formData.tahun_anggaran}
                        onChange={(e) => setFormData(prev => ({ ...prev, tahun_anggaran: e.target.value }))}
                        required
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Tujuan Kegiatan *
                    </label>
                    <textarea
                        rows={3}
                        className="w-full text-sm rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 p-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="Uraikan tujuan dan urgensi kegiatan penugasan..."
                        value={formData.tujuan_kegiatan}
                        onChange={(e) => setFormData(prev => ({ ...prev, tujuan_kegiatan: e.target.value }))}
                        required
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Output Kegiatan
                    </label>
                    <Input
                        type="text"
                        placeholder="Contoh: Laporan Kegiatan Lapangan Terlaksana"
                        value={formData.output_kegiatan}
                        onChange={(e) => setFormData(prev => ({ ...prev, output_kegiatan: e.target.value }))}
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Menimbang
                    </label>
                    <textarea
                        rows={2}
                        className="w-full text-sm rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 p-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="Dasar pertimbangan surat tugas..."
                        value={formData.menimbang}
                        onChange={(e) => setFormData(prev => ({ ...prev, menimbang: e.target.value }))}
                    />
                </div>

                <div className="md:col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Mengingat (Dasar Hukum / Ketentuan)
                        </label>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            leftIcon={<Plus size={14} />}
                            onClick={handleAddMengingat}
                        >
                            Tambah Poin
                        </Button>
                    </div>
                    {mengingatItems.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 w-5">{idx + 1}.</span>
                            <Input
                                type="text"
                                className="flex-1"
                                placeholder={`Dasar hukum ke-${idx + 1}`}
                                value={item}
                                onChange={(e) => handleMengingatChange(idx, e.target.value)}
                            />
                            {mengingatItems.length > 1 && (
                                <Button
                                    type="button"
                                    intent="delete"
                                    className="p-2 h-9 w-9 flex items-center justify-center"
                                    leftIcon={<Trash2 size={14} />}
                                    onClick={() => handleRemoveMengingat(idx)}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

Step1InformasiUmum.propTypes = {
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    satuanKerjaOptions: PropTypes.array.isRequired,
    canChooseSatker: PropTypes.bool.isRequired,
    noSuratMeta: PropTypes.object.isRequired,
    getFullNoSuratPreview: PropTypes.func.isRequired,
    mengingatItems: PropTypes.array.isRequired,
    setMengingatItems: PropTypes.func.isRequired
};

export default Step1InformasiUmum;
