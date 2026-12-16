import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';

/**
 * Komponen Modal Form Tambah/Edit/Lihat Mitra.
 */
const MitraFormModal = ({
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
      ? 'Tambah Mitra'
      : modalMode === 'edit'
      ? 'Edit Mitra'
      : 'Detail Mitra';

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
            Nama Mitra <span className="text-red-500">*</span>
          </label>
          <Input
            value={formData.nama}
            onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
            placeholder="Nama lengkap mitra"
            disabled={isView}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            NIK / NIP
          </label>
          <Input
            value={formData.nik_nip || ''}
            onChange={(e) => setFormData({ ...formData, nik_nip: e.target.value })}
            placeholder="Nomor identitas mitra"
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Jabatan
          </label>
          <Input
            value={formData.jabatan || ''}
            onChange={(e) => setFormData({ ...formData, jabatan: e.target.value })}
            placeholder="Contoh: Petugas Pendataan Lapangan"
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Status
          </label>
          <Select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: parseInt(e.target.value, 10) })}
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

export default MitraFormModal;
