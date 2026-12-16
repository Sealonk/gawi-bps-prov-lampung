import React, { useState } from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import RichTextEditor from '../../../../components/ui/RichTextEditor';
import { Tag, Plus, X } from 'lucide-react';
import { KATEGORI_OPTIONS } from '../hooks/useInformasi';

const TagInput = ({ tags = [], onChange }) => {
  const [inputValue, setInputValue] = useState('');

  const addTag = () => {
    const val = inputValue.trim();
    if (val && !tags.includes(val)) {
      onChange([...tags, val]);
    }
    setInputValue('');
  };

  const removeTag = (tagToRemove) => {
    onChange(tags.filter(t => t !== tagToRemove));
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
          placeholder="Ketik tag lalu tekan Tambah..."
          className="flex-1"
        />
        <Button type="button" variant="outline" onClick={addTag} disabled={!inputValue.trim()}>
          <Plus size={16} />
        </Button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag, idx) => (
            <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
              <Tag size={12} />
              {tag}
              <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500">
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * InformasiFormModal Component
 * 
 * Modal form Tambah dan Ubah informasi berita / pengumuman.
 */
const InformasiFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  submitting = false,
  isAdmin = false
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${modalMode === 'add' ? 'Tambah' : 'Ubah'} Informasi`}
      className="max-w-3xl"
    >
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Judul Informasi <span className="text-red-500">*</span>
          </label>
          <Input
            value={formData.judul}
            onChange={(e) => setFormData(prev => ({ ...prev, judul: e.target.value }))}
            placeholder="Judul pengumuman atau berita..."
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Kategori</label>
            <Select
              value={formData.kategori}
              onChange={(e) => setFormData(prev => ({ ...prev, kategori: e.target.value }))}
            >
              <option value="">Pilih Kategori...</option>
              {KATEGORI_OPTIONS.map((kat) => (
                <option key={kat} value={kat}>{kat}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Pembuat Berita</label>
            <Input
              value={formData.pembuat_berita}
              onChange={(e) => setFormData(prev => ({ ...prev, pembuat_berita: e.target.value }))}
              placeholder="Nama pembuat/sumber berita"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Isi Berita / Pengumuman <span className="text-red-500">*</span>
          </label>
          <RichTextEditor
            value={formData.isi_berita}
            onChange={(content) => setFormData(prev => ({ ...prev, isi_berita: content }))}
            placeholder="Tuliskan isi berita lengkap di sini..."
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Tags / Label</label>
          <TagInput
            tags={formData.cloud_tags}
            onChange={(tags) => setFormData(prev => ({ ...prev, cloud_tags: tags }))}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" intent="submit" disabled={submitting}>
            {submitting ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default InformasiFormModal;
