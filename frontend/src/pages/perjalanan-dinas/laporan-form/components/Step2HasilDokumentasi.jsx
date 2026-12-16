import React from 'react';
import PropTypes from 'prop-types';
import RichTextEditor from '../../../../components/ui/RichTextEditor';
import Input from '../../../../components/ui/Input';
import Button from '../../../../components/ui/Button';
import { Plus, Trash2, Upload } from 'lucide-react';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Step 2: Hasil Kegiatan, Daftar Pejabat & Dokumentasi Foto
 */
const Step2HasilDokumentasi = ({
    formData,
    setFormData,
    pejabatList,
    setPejabatList,
    photos,
    setPhotos,
    setDeletedPhotoIds,
    handlePhotoFileChange
}) => {
    const handlePejabatChange = (index, value) => {
        const list = [...pejabatList];
        list[index] = value;
        setPejabatList(list);
    };

    const addPejabat = () => {
        setPejabatList(prev => [...prev, '']);
    };

    const removePejabat = (index) => {
        if (pejabatList.length === 1) {
            setPejabatList(['']);
            return;
        }
        setPejabatList(prev => prev.filter((_, i) => i !== index));
    };

    const handlePhotoCaptionChange = (index, value) => {
        setPhotos(prev => {
            const list = [...prev];
            list[index] = { ...list[index], caption: value };
            return list;
        });
    };

    const addPhoto = () => {
        setPhotos(prev => {
            if (prev.length >= 4) {
                showAlert.error('Maksimal 4 foto dokumentasi');
                return prev;
            }
            return [...prev, { id: null, file: null, caption: '', preview: '' }];
        });
    };

    const removePhoto = (index) => {
        setPhotos(prev => {
            const target = prev[index];
            if (target?.id) {
                setDeletedPhotoIds(d => d.includes(target.id) ? d : [...d, target.id]);
            }
            if (prev.length === 1) {
                return [{ id: null, file: null, caption: '', preview: '' }];
            }
            return prev.filter((_, i) => i !== index);
        });
    };

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <RichTextEditor
                            label="Uraian Hasil Kegiatan"
                            value={formData.agenda}
                            onChange={(content) => setFormData(prev => ({ ...prev, agenda: content }))}
                            placeholder="Tuliskan uraian hasil kegiatan secara rinci..."
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Contoh Uraian Hasil Kegiatan
                        </label>
                        <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3 sticky top-4">
                            <div className="space-y-3">
                                <div>
                                    <strong className="block mb-1 text-primary text-sm">Agenda</strong>
                                    <p className="font-medium text-sm">Hari 1 (XX Januari 202X)</p>
                                    <ul className="list-disc pl-4 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                        <li>Perjalanan menuju lokasi...</li>
                                        <li>Koordinasi dengan...</li>
                                    </ul>
                                    <p className="font-medium text-sm mt-2">Hari 2 (XX Januari 202X)</p>
                                    <ul className="list-disc pl-4 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                        <li>Pengawasan lapangan...</li>
                                        <li>Perjalanan kembali...</li>
                                    </ul>
                                </div>
                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                    <strong className="block mb-1 text-primary text-sm">Permasalahan</strong>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Isikan apa saja permasalahan yang ditemui selama kegiatan.
                                    </p>
                                </div>
                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                    <strong className="block mb-1 text-primary text-sm">Solusi Pemecahan Masalah</strong>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Isikan apa saja solusi dari permasalahan yang ditemui.
                                    </p>
                                </div>
                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                    <strong className="block mb-1 text-primary text-sm">Pekerjaan yang Telah Diselesaikan</strong>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Isikan apa saja pekerjaan-pekerjaan yang telah diselesaikan.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Daftar Pejabat dan Tempat yang Dikunjungi
                    </label>
                    <div className="space-y-2">
                        {pejabatList.map((item, index) => (
                            <div key={index} className="flex gap-2">
                                <Input
                                    type="text"
                                    value={item}
                                    onChange={(e) => handlePejabatChange(index, e.target.value)}
                                    className="flex-1"
                                    placeholder={`Pejabat / Instansi ${index + 1}`}
                                />
                                <Button
                                    type="button"
                                    intent="delete"
                                    aria-label="Hapus Pejabat"
                                    onClick={() => removePejabat(index)}
                                    leftIcon={<Trash2 size={16} />}
                                />
                            </div>
                        ))}
                        <Button
                            type="button"
                            onClick={addPejabat}
                            intent="submit"
                            leftIcon={<Plus size={14} />}
                        >
                            Tambah Pejabat
                        </Button>
                    </div>
                </div>

                <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Dokumentasi Foto (Maks. 4 foto, maks. 1MB per foto + Caption)
                    </label>
                    <div className="space-y-3">
                        {photos.map((item, index) => (
                            <div key={index} className="grid grid-cols-1 gap-3 items-start p-3 border border-gray-100 dark:border-gray-800 rounded-lg">
                                <div className="space-y-2">
                                    <div
                                        className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-3 hover:border-primary transition-colors cursor-pointer"
                                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handlePhotoFileChange(index, e);
                                        }}
                                    >
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            id={`foto-upload-${index}`}
                                            onChange={(e) => handlePhotoFileChange(index, e)}
                                        />
                                        <label
                                            htmlFor={`foto-upload-${index}`}
                                            className="flex flex-col items-center justify-center cursor-pointer hover:text-primary"
                                        >
                                            <Upload size={20} className="mb-1 text-gray-400" />
                                            <span className="text-xs text-gray-500">
                                                {item.file ? item.file.name : (item.preview ? 'Foto terunggah (klik untuk ganti)' : 'Klik untuk upload foto')}
                                            </span>
                                        </label>
                                    </div>
                                    {item.preview && (
                                        <div className="relative w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                                            <img
                                                src={item.preview}
                                                alt={item.caption || `Foto ${index + 1}`}
                                                className="w-full h-36 object-cover"
                                            />
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-2 items-start">
                                    <Input
                                        type="text"
                                        value={item.caption}
                                        onChange={(e) => handlePhotoCaptionChange(index, e.target.value)}
                                        className="flex-1"
                                        placeholder="Tuliskan caption foto..."
                                    />
                                    {photos.length > 1 && (
                                        <Button
                                            type="button"
                                            intent="delete"
                                            aria-label="Hapus Foto"
                                            onClick={() => removePhoto(index)}
                                            leftIcon={<Trash2 size={16} />}
                                        />
                                    )}
                                </div>
                            </div>
                        ))}
                        <Button
                            type="button"
                            onClick={addPhoto}
                            intent="submit"
                            leftIcon={<Plus size={14} />}
                            disabled={photos.length >= 4}
                        >
                            Tambah Foto
                        </Button>
                        {photos.length >= 4 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                Maksimal 4 foto dokumentasi telah tercapai.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

Step2HasilDokumentasi.propTypes = {
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    pejabatList: PropTypes.array.isRequired,
    setPejabatList: PropTypes.func.isRequired,
    photos: PropTypes.array.isRequired,
    setPhotos: PropTypes.func.isRequired,
    setDeletedPhotoIds: PropTypes.func.isRequired,
    handlePhotoFileChange: PropTypes.func.isRequired
};

export default Step2HasilDokumentasi;
