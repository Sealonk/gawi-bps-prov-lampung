import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';

/**
 * Komponen Modal Form Tambah/Edit/Lihat Jabatan Perjadin.
 */
const JabatanPerjadinFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  yearOptions,
  pegawaiOptions,
  satkerOptions,
  loadingOptions
}) => {
  const isView = modalMode === 'view';
  const title =
    modalMode === 'add'
      ? 'Tambah Jabatan Perjadin'
      : modalMode === 'edit'
      ? 'Edit Jabatan Perjadin'
      : 'Detail Jabatan Perjadin';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Satuan Kerja <span className="text-red-500">*</span>
          </label>
          <SearchableSelect
            options={satkerOptions}
            value={formData.satuan_kerja_kode}
            onChange={(val) => setFormData((prev) => ({ ...prev, satuan_kerja_kode: val }))}
            placeholder="Pilih Satuan Kerja"
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Tahun <span className="text-red-500">*</span>
          </label>
          <Select
            value={formData.tahun}
            onChange={(e) => setFormData((prev) => ({ ...prev, tahun: e.target.value }))}
            disabled={isView}
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            KPA (Kuasa Pengguna Anggaran)
          </label>
          <SearchableSelect
            options={pegawaiOptions}
            value={formData.nip_kpa}
            onChange={(val) => setFormData((prev) => ({ ...prev, nip_kpa: val }))}
            placeholder="Pilih Pegawai KPA"
            loading={loadingOptions}
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            PPK PPIS
          </label>
          <SearchableSelect
            options={pegawaiOptions}
            value={formData.nip_ppk_ppis}
            onChange={(val) => setFormData((prev) => ({ ...prev, nip_ppk_ppis: val }))}
            placeholder="Pilih Pegawai PPK PPIS"
            loading={loadingOptions}
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            PPK Dukman
          </label>
          <SearchableSelect
            options={pegawaiOptions}
            value={formData.nip_ppk_dukman}
            onChange={(val) => setFormData((prev) => ({ ...prev, nip_ppk_dukman: val }))}
            placeholder="Pilih Pegawai PPK Dukman"
            loading={loadingOptions}
            disabled={isView}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Bendahara Pengeluaran
          </label>
          <SearchableSelect
            options={pegawaiOptions}
            value={formData.nip_bendahara_pengeluaran}
            onChange={(val) => setFormData((prev) => ({ ...prev, nip_bendahara_pengeluaran: val }))}
            placeholder="Pilih Pegawai Bendahara Pengeluaran"
            loading={loadingOptions}
            disabled={isView}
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

export default JabatanPerjadinFormModal;
