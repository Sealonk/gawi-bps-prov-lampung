import React, { useMemo } from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';

/**
 * Komponen Modal Form Tambah/Edit/Lihat Akun Bank.
 */
const AkunBankFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  satuanKerjaList,
  pegawaiOptions,
  mitraOptions,
  stakeholderOptions = [],
  loadingPegawai
}) => {
  const selectedPemilikLabel = useMemo(() => {
    const tipe = formData.tipe_pemilik || 'Pegawai';
    if (tipe === 'Mitra') {
      const nikNip = String(formData.nik_nip || '');
      if (!nikNip) return '';
      const found = (mitraOptions || []).find((m) => String(m.nik_nip) === nikNip);
      return found?.label || nikNip;
    }
    if (tipe === 'Stakeholder') {
      const stkId = String(formData.stakeholder_id || '');
      if (!stkId) return '';
      const found = (stakeholderOptions || []).find((s) => String(s.id) === stkId);
      return found?.label || stkId;
    }
    const nip = String(formData.nip_baru || '');
    if (!nip) return '';
    const found = (pegawaiOptions || []).find((p) => String(p.nip_baru) === nip);
    return found?.label || nip;
  }, [formData.tipe_pemilik, formData.nip_baru, formData.nik_nip, formData.stakeholder_id, pegawaiOptions, mitraOptions, stakeholderOptions]);

  const title =
    modalMode === 'add'
      ? 'Tambah Akun Bank'
      : modalMode === 'edit'
      ? 'Edit Akun Bank'
      : 'Detail Akun Bank';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Satuan Kerja <span className="text-red-500">*</span>
          </label>
          <SearchableSelect
            options={(Array.isArray(satuanKerjaList) ? satuanKerjaList : []).map((s) => ({
              label: s.nama,
              value: s.kode
            }))}
            value={formData.satuan_kerja_kode}
            onChange={(val) => setFormData((prev) => ({ ...prev, satuan_kerja_kode: val }))}
            placeholder="Pilih Satuan Kerja"
            disabled={modalMode === 'view'}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Tipe Pemilik <span className="text-red-500">*</span>
          </label>
          <Select
            value={formData.tipe_pemilik}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                tipe_pemilik: e.target.value,
                nip_baru: '',
                nik_nip: '',
                stakeholder_id: ''
              }))
            }
            disabled={modalMode === 'view'}
          >
            <option value="Pegawai">Pegawai</option>
            <option value="Mitra">Mitra</option>
            <option value="Stakeholder">Stakeholder</option>
          </Select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {formData.tipe_pemilik === 'Mitra'
              ? 'Mitra'
              : formData.tipe_pemilik === 'Stakeholder'
              ? 'Stakeholder'
              : 'Pegawai'}{' '}
            <span className="text-red-500">*</span>
          </label>
          <SearchableSelect
            options={
              formData.tipe_pemilik === 'Mitra'
                ? mitraOptions
                : formData.tipe_pemilik === 'Stakeholder'
                ? stakeholderOptions
                : pegawaiOptions
            }
            value={
              formData.tipe_pemilik === 'Mitra'
                ? formData.nik_nip
                : formData.tipe_pemilik === 'Stakeholder'
                ? formData.stakeholder_id
                : formData.nip_baru
            }
            onChange={(val) =>
              setFormData((prev) => ({
                ...prev,
                ...(prev.tipe_pemilik === 'Mitra'
                  ? { nik_nip: val }
                  : prev.tipe_pemilik === 'Stakeholder'
                  ? { stakeholder_id: val }
                  : { nip_baru: val })
              }))
            }
            placeholder={
              formData.tipe_pemilik === 'Mitra'
                ? 'Cari mitra...'
                : formData.tipe_pemilik === 'Stakeholder'
                ? 'Cari stakeholder...'
                : 'Cari pegawai...'
            }
            labelKey="label"
            valueKey={
              formData.tipe_pemilik === 'Mitra'
                ? 'nik_nip'
                : formData.tipe_pemilik === 'Stakeholder'
                ? 'id'
                : 'nip_baru'
            }
            loading={loadingPegawai}
            disabled={modalMode === 'view'}
          />
          {selectedPemilikLabel ? (
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{selectedPemilikLabel}</div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              No Rekening <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              value={formData.no_rekening}
              onChange={(e) => setFormData((prev) => ({ ...prev, no_rekening: e.target.value }))}
              disabled={modalMode === 'view'}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nama Bank <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              value={formData.nama_bank}
              onChange={(e) => setFormData((prev) => ({ ...prev, nama_bank: e.target.value }))}
              disabled={modalMode === 'view'}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nama Rekening <span className="text-red-500">*</span>
          </label>
          <Input
            type="text"
            value={formData.nama_rekening}
            onChange={(e) => setFormData((prev) => ({ ...prev, nama_rekening: e.target.value }))}
            disabled={modalMode === 'view'}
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
          {modalMode !== 'view' && (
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

export default AkunBankFormModal;
