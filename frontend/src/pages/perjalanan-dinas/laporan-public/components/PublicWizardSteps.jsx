import React from 'react';
import PropTypes from 'prop-types';
import { Plus, Trash2, Upload } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import RichTextEditor from '../../../../components/ui/RichTextEditor';
import { formatDateRange, formatCurrencyID } from '../../../../lib/dateUtils';

/**
 * Langkah 1: Informasi Surat Tugas dan Status Kehadiran Pelaksana.
 */
export const PublicStep1Pelaksana = ({ suratTugasData, pelaksanaChecklist, setPelaksanaChecklist }) => (
  <div className="space-y-6">
    <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-sm space-y-2 border border-blue-100 dark:border-blue-800">
      <div className="font-semibold text-blue-900 dark:text-blue-300">Kegiatan:</div>
      <div className="text-gray-800 dark:text-gray-200">{suratTugasData?.tujuan_kegiatan || '-'}</div>
      <div className="text-xs text-gray-500">
        Waktu: {formatDateRange(suratTugasData?.tgl_berangkat, suratTugasData?.tgl_pulang)}
      </div>
    </div>

    <div className="space-y-3">
      <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
        Status Keberangkatan Pelaksana:
      </h3>
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800 text-xs">
            <tr>
              <th className="px-4 py-2 text-left">Nama</th>
              <th className="px-4 py-2 text-center w-36">Status</th>
              <th className="px-4 py-2 text-left">Alasan (Jika Batal)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {pelaksanaChecklist.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2 font-medium">{p.nama}</td>
                <td className="px-4 py-2 text-center">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={p.status_kehadiran === 1}
                      onChange={(e) =>
                        setPelaksanaChecklist((prev) =>
                          prev.map((item) =>
                            item.id === p.id ? { ...item, status_kehadiran: e.target.checked ? 1 : 0 } : item
                          )
                        )
                      }
                      className="rounded text-primary"
                    />
                    {p.status_kehadiran === 1 ? 'Berangkat' : 'Tidak'}
                  </label>
                </td>
                <td className="px-4 py-2">
                  {p.status_kehadiran === 0 && (
                    <Input
                      value={p.alasan || ''}
                      onChange={(e) =>
                        setPelaksanaChecklist((prev) =>
                          prev.map((item) => (item.id === p.id ? { ...item, alasan: e.target.value } : item))
                        )
                      }
                      placeholder="Alasan tidak berangkat..."
                      className="text-xs"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

/**
 * Langkah 2: Uraian Hasil Kegiatan dan Unggah Foto Dokumentasi.
 */
export const PublicStep2UraianFoto = ({ formData, setFormData, photos, setPhotos, handlePhotoFileChange }) => (
  <div className="space-y-6">
    <RichTextEditor
      label="Uraian Hasil Kegiatan"
      value={formData.agenda}
      onChange={(content) => setFormData((prev) => ({ ...prev, agenda: content }))}
    />

    <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
        Foto Dokumentasi (Maks. 4 foto, maks. 1MB per foto)
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {photos.map((item, index) => (
          <div key={index} className="p-3 border rounded-lg space-y-2">
            <input
              type="file"
              accept="image/*"
              id={`public-photo-${index}`}
              className="hidden"
              onChange={(e) => handlePhotoFileChange(index, e)}
            />
            <label
              htmlFor={`public-photo-${index}`}
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary"
            >
              <Upload size={20} className="text-gray-400 mb-1" />
              <span className="text-xs text-gray-500">
                {item.file ? item.file.name : item.preview ? 'Ganti foto' : 'Upload foto'}
              </span>
            </label>
            {item.preview && <img src={item.preview} alt="Dokumentasi" className="w-full h-32 object-cover rounded" />}
            <Input
              value={item.caption}
              onChange={(e) => {
                const val = e.target.value;
                setPhotos((prev) => prev.map((ph, i) => (i === index ? { ...ph, caption: val } : ph)));
              }}
              placeholder="Caption foto..."
              className="text-xs"
            />
          </div>
        ))}
      </div>
    </div>
  </div>
);

/**
 * Langkah 3: Daftar Rincian Kwitansi Biaya Riil.
 */
export const PublicStep3Biaya = ({ biayaItems, setBiayaItems, onOpenAddBiaya }) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Daftar Kwitansi Riil:</h3>
      <Button type="button" onClick={onOpenAddBiaya} intent="submit" leftIcon={<Plus size={16} />}>
        Tambah Biaya
      </Button>
    </div>
    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-800 text-xs">
          <tr>
            <th className="px-4 py-2 text-left">Pelaksana</th>
            <th className="px-4 py-2 text-left">Jenis</th>
            <th className="px-4 py-2 text-right">Total</th>
            <th className="px-4 py-2 text-center w-16">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {biayaItems.length === 0 ? (
            <tr>
              <td colSpan={4} className="text-center py-6 text-gray-400">
                Belum ada rincian biaya.
              </td>
            </tr>
          ) : (
            biayaItems.map((item, idx) => (
              <tr key={idx}>
                <td className="px-4 py-2 font-medium">{item.pelaksanaLabel}</td>
                <td className="px-4 py-2">{item.jenis}</td>
                <td className="px-4 py-2 text-right font-semibold">
                  {formatCurrencyID(Number(item.total || 0))}
                </td>
                <td className="px-4 py-2 text-center">
                  <Button
                    type="button"
                    intent="delete"
                    onClick={() => setBiayaItems((prev) => prev.filter((_, i) => i !== idx))}
                    leftIcon={<Trash2 size={14} />}
                    className="px-2 py-1 text-xs"
                  />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

PublicStep1Pelaksana.propTypes = {
  suratTugasData: PropTypes.object,
  pelaksanaChecklist: PropTypes.array.isRequired,
  setPelaksanaChecklist: PropTypes.func.isRequired
};

PublicStep2UraianFoto.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  photos: PropTypes.array.isRequired,
  setPhotos: PropTypes.func.isRequired,
  handlePhotoFileChange: PropTypes.func.isRequired
};

PublicStep3Biaya.propTypes = {
  biayaItems: PropTypes.array.isRequired,
  setBiayaItems: PropTypes.func.isRequired,
  onOpenAddBiaya: PropTypes.func.isRequired
};
