import React from 'react';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { KATEGORI } from '../../../../constants/bmnDemo';
import FormField from '../../shared/FormField';

/** Usulan barang yang belum dimiliki kantor, jadi diisi manual tanpa scan QR. */
const UsulanSection = ({ form, ubah, errors }) => (
  <div className="grid gap-4 sm:grid-cols-2">
    <FormField label="Nama barang" required htmlFor="usulan-nama" error={errors.nama_barang}>
      <Input id="usulan-nama" value={form.nama_barang} onChange={(e) => ubah({ nama_barang: e.target.value })} placeholder="Misalnya: Scanner dokumen" />
    </FormField>
    <FormField label="Kategori" required htmlFor="usulan-kategori">
      <Select id="usulan-kategori" value={form.kategori} onChange={(e) => ubah({ kategori: e.target.value })}>
        {KATEGORI.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
      </Select>
    </FormField>
    <FormField label="Spesifikasi / merk" htmlFor="usulan-spek">
      <Input id="usulan-spek" value={form.merk_tipe} onChange={(e) => ubah({ merk_tipe: e.target.value })} placeholder="Boleh dikosongkan" />
    </FormField>
    <FormField label="Jumlah unit" required htmlFor="usulan-jumlah" error={errors.jumlah}>
      <Input id="usulan-jumlah" type="number" min="1" step="1" value={form.jumlah} onChange={(e) => ubah({ jumlah: e.target.value })} />
    </FormField>
  </div>
);

export default UsulanSection;
