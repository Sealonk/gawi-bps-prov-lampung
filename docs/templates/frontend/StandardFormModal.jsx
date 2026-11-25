import React, { useState, useEffect } from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

/**
 * StandardFormModal Component
 * 
 * Modal Form untuk Tambah Data Baru maupun Ubah Data yang sudah ada.
 * Menggunakan Modal GAWI yang otomatis memiliki transisi gerak dari bawah ke tengah
 * (animate-modal-slide-up) dan tombol berikon sesuai standar UI.
 * 
 * Standar baris kode file ini: 100 - 180 baris.
 * 
 * @param {boolean} isOpen - Status buka/tutup modal
 * @param {Function} onClose - Callback saat modal ditutup
 * @param {Function} onSave - Callback saat form di-submit
 * @param {Object} initialData - Data awal saat mode edit (null jika tambah baru)
 * @param {boolean} isSubmitting - State loading tombol simpan
 */
const StandardFormModal = ({
  isOpen,
  onClose,
  onSave,
  initialData = null,
  isSubmitting = false,
}) => {
  // 1. Inisialisasi state form
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    status: 1,
    keterangan: '',
  });

  const [errors, setErrors] = useState({});

  // 2. Sinkronisasi state saat modal dibuka atau initialData berubah
  useEffect(() => {
    if (initialData) {
      setFormData({
        kode: initialData.kode || '',
        nama: initialData.nama || '',
        status: initialData.status !== undefined ? (initialData.status ? 1 : 0) : 1,
        keterangan: initialData.keterangan || '',
      });
    } else {
      // Reset form ke nilai default untuk mode create
      setFormData({
        kode: '',
        nama: '',
        status: 1,
        keterangan: '',
      });
    }
    setErrors({});
  }, [initialData, isOpen]);

  // Handler perubahan input
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Bersihkan pesan error saat field diisi
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Validasi lokal sebelum submit ke parent
  const validate = () => {
    const newErrors = {};
    if (!formData.kode.trim()) newErrors.kode = 'Kode wajib diisi';
    if (!formData.nama.trim()) newErrors.nama = 'Nama entitas wajib diisi';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Ubah Data Entitas' : 'Tambah Data Entitas Baru'}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Field Kode */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
            Kode Entitas <span className="text-rose-500">*</span>
          </label>
          <Input
            name="kode"
            value={formData.kode}
            onChange={handleChange}
            placeholder="Contoh: KOD-001"
            disabled={isSubmitting || !!initialData} // Seringkali kode tidak boleh diubah saat edit
          />
          {errors.kode && (
            <p className="mt-1 text-xs text-rose-500">{errors.kode}</p>
          )}
        </div>

        {/* Field Nama */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
            Nama Entitas <span className="text-rose-500">*</span>
          </label>
          <Input
            name="nama"
            value={formData.nama}
            onChange={handleChange}
            placeholder="Masukkan nama lengkap entitas..."
            disabled={isSubmitting}
          />
          {errors.nama && (
            <p className="mt-1 text-xs text-rose-500">{errors.nama}</p>
          )}
        </div>

        {/* Field Status */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
            Status
          </label>
          <Select
            name="status"
            value={formData.status}
            onChange={handleChange}
            disabled={isSubmitting}
          >
            <option value={1}>Aktif</option>
            <option value={0}>Non-Aktif</option>
          </Select>
        </div>

        {/* Action Buttons Standar: Cancel & Submit */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button
            type="button"
            intent="cancel"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>

          <Button
            type="submit"
            intent="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default StandardFormModal;
