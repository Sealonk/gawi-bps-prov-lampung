import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';

/**
 * Komponen Modal Form Tambah/Edit/Lihat Ruang Rapat.
 */
const RapatRuanganFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  satuanKerjaList
}) => {
  const isView = modalMode === 'view';
  const title =
    modalMode === 'add'
      ? 'Tambah Ruangan Rapat'
      : modalMode === 'edit'
      ? 'Edit Ruangan Rapat'
      : 'Detail Ruangan Rapat';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Satuan Kerja <span className="text-red-500">*</span>
          </label>
          <SearchableSelect
            options={(satuanKerjaList || []).map((s) => ({
              label: `${s.kode} - ${s.nama}`,
              value: s.kode
            }))}
            value={formData.satuan_kerja_kode}
            onChange={(val) => setFormData({ ...formData, satuan_kerja_kode: val })}
            placeholder="Pilih Satuan Kerja"
            disabled={isView}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nama Ruangan <span className="text-red-500">*</span>
          </label>
          <Input
            value={formData.nama_room}
            onChange={(e) => setFormData({ ...formData, nama_room: e.target.value })}
            placeholder="Contoh: Ruang Rapat Sasangga Banua"
            disabled={isView}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Lokasi
          </label>
          <Input
            value={formData.lokasi}
            onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })}
            placeholder="Contoh: Gedung A Lantai 2"
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Kapasitas (Orang) <span className="text-red-500">*</span>
          </label>
          <Input
            type="number"
            value={formData.kapasitas}
            onChange={(e) => setFormData({ ...formData, kapasitas: e.target.value })}
            placeholder="Contoh: 30"
            disabled={isView}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Deskripsi / Fasilitas
          </label>
          <textarea
            className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
            rows="3"
            value={formData.deskripsi || ''}
            onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
            placeholder="Fasilitas ruangan..."
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Status
          </label>
          <Select
            value={formData.status ? 1 : 0}
            onChange={(e) => setFormData({ ...formData, status: e.target.value === '1' })}
            disabled={isView}
          >
            <option value={1}>Aktif</option>
            <option value={0}>Non-Aktif</option>
          </Select>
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
              leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">save</span>}
            >
              Simpan
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default RapatRuanganFormModal;
