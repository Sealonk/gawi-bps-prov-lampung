import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { createBarangs, nupBerikutnya, updateBarang } from '../../../../services/bmn/barangService';
import FormField from '../../shared/FormField';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import BarangFields, { FORM_AWAL, keDataBarang, periksaTipe } from './BarangFields';
import SoftwareEditor from './SoftwareEditor';

const isiAwal = (barang) =>
  barang ? Object.fromEntries(Object.keys(FORM_AWAL).map((k) => [k, barang[k] ?? FORM_AWAL[k]])) : FORM_AWAL;

/** Tambah satu barang atau ubah data master barang. */
const BarangFormModal = ({ barang, onClose }) => {
  const [form, setForm] = useState(() => isiAwal(barang));
  const [errorTipe, setErrorTipe] = useState(null);
  const { jalankan, proses, errors } = useBmnAksi(
    (data) => (barang ? updateBarang(barang.id, data) : createBarangs([data])),
    { onSuccess: onClose }
  );
  const saranNup = /^\d{10}$/.test(form.kode_barang) ? nupBerikutnya(form.kode_barang) : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const masalah = periksaTipe(form);
    setErrorTipe(masalah);
    if (masalah) return;
    const data = keDataBarang(form);
    jalankan({ ...data, software: form.kategori === 'tik' ? form.software : [] });
  };

  return (
    <Modal isOpen onClose={onClose} title={barang ? 'Ubah Data Barang' : 'Tambah Barang'}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <BarangFields form={form} setForm={setForm} edit={Boolean(barang)} errorTipe={form.jenis_bmn ? null : errorTipe} />
        <FormField label="NUP" required htmlFor="barang-nup" error={errors.nup} hint={!barang && saranNup ? `NUP berikutnya yang kosong: ${saranNup}` : undefined}>
          <Input id="barang-nup" type="number" min="1" step="1" required disabled={Boolean(barang)} value={form.nup} onChange={(e) => setForm({ ...form, nup: e.target.value })} />
        </FormField>
        {form.kategori === 'tik' && (
          <SoftwareEditor software={form.software || []} onChange={(software) => setForm((lama) => ({ ...lama, software }))} />
        )}
        {barang && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Pemegang diganti lewat layanan Penyerahan / Pindah Kepemilikan agar tercatat di histori.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Save size={16} />} disabled={proses}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
};

export default BarangFormModal;
