import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { simpanRuangan } from '../../../../services/bmn/ruanganService';
import FormField from '../../shared/FormField';
import PilihSatker from '../../shared/PilihSatker';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';

const FIELDS = [
  { key: 'kode', label: 'Kode ruangan', required: true, maxLength: 30, placeholder: 'Misalnya: 2-UMUM' },
  { key: 'nama', label: 'Nama ruangan', required: true, maxLength: 100, placeholder: 'Misalnya: Ruang Umum' },
  { key: 'lantai', label: 'Lantai', maxLength: 20, placeholder: 'Misalnya: 2' },
  { key: 'penanggung_jawab_nama', label: 'Penanggung jawab', maxLength: 150, hint: 'Tampil di DBR publik dan sebagai penanda tangan.' },
  { key: 'penanggung_jawab_nip', label: 'NIP penanggung jawab', maxLength: 50, hint: 'Hanya untuk DBR cetak, tidak tampil di halaman publik.' },
];

const Centang = ({ checked, onChange, children }) => (
  <label className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
    <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {children}
  </label>
);

const RuanganFormModal = ({ ruangan, onClose }) => {
  const { profil } = useBmnPeran();
  const [form, setForm] = useState(() => ({
    satuan_kerja_kode: ruangan.satuan_kerja_kode ?? profil.satker,
    ...Object.fromEntries(FIELDS.map((f) => [f.key, ruangan[f.key] ?? ''])),
    is_gudang: ruangan.is_gudang ?? false,
    aktif: ruangan.aktif ?? true,
  }));
  const { jalankan, proses, errors } = useBmnAksi((data) => simpanRuangan(ruangan.id, data), { onSuccess: onClose });
  const ubah = (ubahan) => setForm((lama) => ({ ...lama, ...ubahan }));

  return (
    <Modal isOpen onClose={onClose} title={ruangan.id ? 'Ubah Ruangan' : 'Tambah Ruangan'} size="md">
      <form onSubmit={(e) => { e.preventDefault(); jalankan(form); }} className="space-y-4">
        {!ruangan.id && (
          <PilihSatker value={form.satuan_kerja_kode} onChange={(satuan_kerja_kode) => ubah({ satuan_kerja_kode })} error={errors.satuan_kerja_kode} />
        )}
        {FIELDS.map(({ key, label, hint, ...props }) => (
          <FormField key={key} label={label} required={props.required} hint={hint} htmlFor={`ruangan-${key}`} error={errors[key]}>
            <Input id={`ruangan-${key}`} {...props} value={form[key]} onChange={(e) => ubah({ [key]: e.target.value })} />
          </FormField>
        ))}
        <Centang checked={form.is_gudang} onChange={(is_gudang) => ubah({ is_gudang })}>Gudang BMN, tempat barang yang menunggu penghapusan</Centang>
        <Centang checked={form.aktif} onChange={(aktif) => ubah({ aktif })}>Aktif, dapat dipilih sebagai lokasi barang</Centang>
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Save size={16} />} disabled={proses}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
};

export default RuanganFormModal;
