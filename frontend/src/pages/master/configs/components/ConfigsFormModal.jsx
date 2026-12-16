import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';

/**
 * Komponen Modal Form Tambah/Edit/Lihat Konfigurasi Sistem.
 */
const ConfigsFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  submitting,
  satkerOptions,
  satkerLoading,
  availableKeys
}) => {
  const isView = modalMode === 'view';
  const title =
    modalMode === 'add'
      ? 'Tambah Konfigurasi'
      : modalMode === 'edit'
      ? 'Edit Konfigurasi'
      : 'Detail Konfigurasi';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Satuan Kerja
          </label>
          <SearchableSelect
            options={[
              { label: 'Global (Berlaku untuk Semua Satker)', value: '' },
              ...(satkerOptions || []).map((s) => ({
                label: `${s.kode} - ${s.nama}`,
                value: s.kode
              }))
            ]}
            value={formData.satuan_kerja_kode}
            onChange={(val) => setFormData({ ...formData, satuan_kerja_kode: val })}
            placeholder="Pilih Satuan Kerja"
            loading={satkerLoading}
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Key <span className="text-red-500">*</span>
          </label>
          <Input
            value={formData.key}
            onChange={(e) => {
              const k = e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '');
              const desc = availableKeys[k]?.description || formData.description;
              setFormData({ ...formData, key: k, description: desc });
            }}
            placeholder="CONTOH_KEY_KONFIGURASI"
            disabled={isView || modalMode === 'edit'}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Deskripsi
          </label>
          <Input
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Keterangan fungsi konfigurasi..."
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Value (JSON atau String) <span className="text-red-500">*</span>
          </label>
          <textarea
            className="w-full font-mono text-xs px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            rows="6"
            value={formData.value}
            onChange={(e) => setFormData({ ...formData, value: e.target.value })}
            placeholder='["item1", "item2"] atau {"key": "val"}'
            disabled={isView}
            required
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">close</span>}
            onClick={onClose}
          >
            Tutup
          </Button>
          {!isView && (
            <Button
              type="submit"
              intent="submit"
              disabled={submitting}
              leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">save</span>}
            >
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default ConfigsFormModal;
