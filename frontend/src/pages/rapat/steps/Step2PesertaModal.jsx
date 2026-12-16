import React from 'react';
import { X, Save } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import SearchableSelect from '../../../components/ui/SearchableSelect';

export const STEP2_MODES = {
  ADD: 'add',
  EDIT: 'edit',
};

export const KATEGORI_OPTIONS = [
  { value: 'bps', label: 'Organik (BPS)' },
  { value: 'stakeholder', label: 'Stakeholder' },
  { value: 'non_bps', label: 'Mitra' },
];

/**
 * Komponen Modal Tambah / Edit Peserta Rapat (Organik, Stakeholder, Mitra).
 * Mendukung pilihan cepat dari master data maupun input manual dengan opsi simpan ke master.
 */
const Step2PesertaModal = ({
  isOpen,
  mode,
  formRow,
  pegawaiOptions,
  mitraOptions,
  stakeholderOptions = [],
  loadingPegawai,
  loadingMitra,
  loadingStakeholder = false,
  savingRow = false,
  onClose,
  onChange,
  onPickNipBaru,
  onPickMitra,
  onPickStakeholder,
  onSave,
}) => {
  const isOrganik = formRow.kategori === 'bps';
  const isStakeholder = formRow.kategori === 'stakeholder';
  const isMitra = formRow.kategori === 'non_bps';
  const canSaveToMaster = (isStakeholder || isMitra) && !formRow.pickedMasterId;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === STEP2_MODES.ADD ? 'Tambah Peserta Rapat' : 'Edit Peserta Rapat'}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kategori <span className="text-red-500">*</span>
            </label>
            <select
              name="kategori"
              value={formRow.kategori}
              onChange={onChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white text-sm"
            >
              {KATEGORI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {isOrganik
                ? 'Pilih Pegawai'
                : isStakeholder
                ? 'Pilih Stakeholder (Opsional)'
                : 'Pilih Mitra (Opsional)'}
            </label>
            {isOrganik ? (
              <SearchableSelect
                options={pegawaiOptions}
                value={formRow.nip_baru}
                onChange={onPickNipBaru}
                placeholder={loadingPegawai ? 'Memuat data pegawai...' : 'Pilih pegawai...'}
                labelKey="nama"
                valueKey="nip_baru"
                loading={loadingPegawai}
              />
            ) : isStakeholder ? (
              <SearchableSelect
                options={stakeholderOptions}
                value={formRow.pickedMasterId || ''}
                onChange={onPickStakeholder}
                placeholder={loadingStakeholder ? 'Memuat stakeholder...' : 'Cari stakeholder atau isi manual...'}
                labelKey="nama"
                valueKey="_optValue"
                loading={loadingStakeholder}
              />
            ) : (
              <SearchableSelect
                options={mitraOptions}
                value={formRow.pickedMasterId || ''}
                onChange={onPickMitra}
                placeholder={loadingMitra ? 'Memuat data mitra...' : 'Cari mitra atau isi manual...'}
                labelKey="nama"
                valueKey="_optValue"
                loading={loadingMitra}
              />
            )}
          </div>

          {!isOrganik && (
            <p className="md:col-span-2 -mt-2 text-xs text-gray-500 dark:text-gray-400">
              Jika peserta belum terdaftar di database, kosongkan pilihan di atas dan ketik langsung data peserta di bawah.
            </p>
          )}

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nama <span className="text-red-500">*</span>
            </label>
            <Input name="nama" value={formRow.nama} onChange={onChange} placeholder="Nama lengkap peserta" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {isOrganik ? 'NIP' : isStakeholder ? 'NIP / NIK' : 'NIK'}
            </label>
            <Input
              name="nip_baru"
              value={formRow.nip_baru}
              onChange={onChange}
              placeholder={isOrganik ? 'NIP pegawai' : isStakeholder ? 'Opsional' : 'NIK mitra (opsional)'}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Jabatan</label>
            <Input name="jabatan" value={formRow.jabatan} onChange={onChange} placeholder="Opsional" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Satuan Kerja / Instansi {formRow.saveToMaster && isStakeholder && <span className="text-red-500">*</span>}
            </label>
            <Input
              name="satker"
              value={formRow.satker}
              onChange={onChange}
              placeholder={isStakeholder ? 'Contoh: Bappeda Provinsi Lampung' : 'Opsional'}
            />
          </div>

          {canSaveToMaster && (
            <div className="md:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 dark:border-emerald-800/60 dark:bg-emerald-900/15">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-emerald-900 dark:text-emerald-200">
                <input
                  type="checkbox"
                  name="saveToMaster"
                  checked={Boolean(formRow.saveToMaster)}
                  onChange={onChange}
                  className="mt-0.5 h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  <strong className="font-semibold">
                    Sekalian simpan ke Master {isStakeholder ? 'Stakeholder' : 'Mitra'}
                  </strong>
                  <span className="block text-[11px] text-emerald-700 dark:text-emerald-300/80">
                    Centang jika ingin peserta ini tersimpan permanen di Master Data agar mudah dipilih kembali.
                  </span>
                </span>
              </label>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={savingRow} leftIcon={<X size={14} />}>
            Batal
          </Button>
          <Button onClick={onSave} disabled={savingRow} intent="submit" leftIcon={<Save size={14} />}>
            {savingRow ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default Step2PesertaModal;
