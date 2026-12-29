import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { simpanRekanan } from '../../../../services/bmn/rekananService';
import FormField from '../../shared/FormField';
import PilihSatker from '../../shared/PilihSatker';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';

const FIELDS = [
  { key: 'nama', label: 'Nama rekanan', required: true },
  { key: 'bidang', label: 'Bidang', placeholder: 'Misalnya: Servis TIK' },
  { key: 'kontak', label: 'Nama kontak' },
  { key: 'telepon', label: 'Telepon', type: 'tel' },
  { key: 'alamat', label: 'Alamat' },
];

// TODO(konfirmasi tim BMN #4): tambah pilihan jenis rekanan bila vendor pengadaan ikut dicatat.
const RekananFormModal = ({ rekanan, onClose, onTersimpan }) => {
  const { profil } = useBmnPeran();
  const [form, setForm] = useState(() => ({
    satuan_kerja_kode: rekanan.satuan_kerja_kode ?? profil.satker,
    ...Object.fromEntries(FIELDS.map((f) => [f.key, rekanan.nama ? rekanan[f.key] ?? '' : ''])),
    aktif: rekanan.aktif ?? true,
  }));
  const { jalankan, proses, errors } = useBmnAksi((data) => simpanRekanan(rekanan.id, data), {
    onSuccess: (tersimpan) => { onTersimpan?.(tersimpan); onClose(); },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    jalankan(form);
  };

  return (
    <Modal isOpen onClose={onClose} title={rekanan.id ? 'Ubah Rekanan' : 'Tambah Rekanan'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {!rekanan.id && (
          <PilihSatker value={form.satuan_kerja_kode} onChange={(kode) => setForm({ ...form, satuan_kerja_kode: kode })} error={errors.satuan_kerja_kode} />
        )}
        {FIELDS.map(({ key, label, ...props }) => (
          <FormField key={key} label={label} required={props.required} htmlFor={`rekanan-${key}`} error={errors[key]}>
            <Input id={`rekanan-${key}`} {...props} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </FormField>
        ))}
        <label className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
          <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} />
          Aktif, dapat dipilih saat meneruskan perbaikan
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Save size={16} />} disabled={proses}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
};

export default RekananFormModal;
