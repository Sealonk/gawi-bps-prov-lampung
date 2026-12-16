import React from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

/**
 * Modal Form Tambah / Edit Panduan
 * Menyediakan form pengisian judul, kategori, konten materi, dan unggah file panduan
 */
const PanduanFormModal = ({
  isOpen,
  modalMode,
  formData,
  setFormData,
  onClose,
  onSubmit,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalMode === 'add' ? 'Tambah Panduan Baru' : 'Edit Panduan'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Judul Panduan</label>
          <Input
            type="text"
            value={formData.judul}
            onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
            required
            placeholder="Contoh: Panduan Pembuatan Laporan Perjadin"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Kategori</label>
          <Select
            value={formData.kategori}
            onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
          >
            <option value="perjadin">Perjalanan Dinas</option>
            <option value="rapat">Rapat & Ruangan</option>
            <option value="dokumen">Dokumen & Arsip</option>
            <option value="umum">Umum & Akun</option>
            <option value="lainnya">Lainnya</option>
          </Select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Uraian / Ringkasan</label>
          <textarea
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            rows="3"
            value={formData.konten}
            onChange={(e) => setFormData({ ...formData, konten: e.target.value })}
            placeholder="Ringkasan atau isi materi panduan..."
          ></textarea>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">File Dokumen (PDF/Word Opsional)</label>
          <Input
            type="file"
            onChange={(e) => setFormData({ ...formData, file: e.target.files[0] })}
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="is_active"
            checked={formData.is_active}
            onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
            className="rounded border-gray-300 text-primary focus:ring-primary"
          />
          <label htmlFor="is_active" className="text-sm">Publikasikan segera (Aktif)</label>
        </div>
        <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            leftIcon={<X size={16} />}
          >
            Batal
          </Button>
          <Button
            type="submit"
            intent="submit"
            leftIcon={<Save size={16} />}
          >
            Simpan Panduan
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default PanduanFormModal;
