import React from 'react';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { KATEGORI, KONDISI, PEGAWAI_DEMO, RUANGAN_DEMO } from '../../../../constants/bmnDemo';
import { toIsoDate } from '../../../../lib/dateUtils';
import FormField from '../../shared/FormField';

export const FORM_AWAL = {
  kategori: 'tik',
  jenis_bmn: '',
  kode_barang: '',
  nup: '',
  nama_barang: '',
  merk: '',
  tipe: '',
  kondisi: 'Baik',
  tanggal_perolehan: toIsoDate(),
  nilai_perolehan: '',
  lokasi_ruangan: '',
  pegawai_nip_baru: '',
  software: [],
};

/** Mengubah isian form menjadi data barang siap simpan. */
export const keDataBarang = ({ pegawai_nip_baru: nip, nilai_perolehan: nilai, lokasi_ruangan: lokasi, ...form }) => ({
  ...form,
  nup: Number(form.nup),
  nilai_perolehan: Number(nilai) || 0,
  lokasi_ruangan: lokasi || null,
  pegawai_nip_baru: nip || null,
  nama_pengguna: PEGAWAI_DEMO.find((p) => p.nip === nip)?.nama ?? null,
});

/** Isian barang yang dipakai bersama oleh tambah satuan, ubah, dan tambah bulk. */
const BarangFields = ({ form, setForm, edit = false }) => {
  const isi = (field) => ({
    id: `barang-${field}`,
    value: form[field] ?? '',
    onChange: (e) => setForm((lama) => ({ ...lama, [field]: e.target.value })),
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Kategori" required htmlFor="barang-kategori">
        <Select {...isi('kategori')}>{KATEGORI.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select>
      </FormField>
      <FormField label="Jenis barang" required htmlFor="barang-jenis_bmn">
        <Input {...isi('jenis_bmn')} required placeholder="Misalnya: Laptop" />
      </FormField>
      <FormField label="Kode barang" required htmlFor="barang-kode_barang" hint="10 digit angka">
        <Input {...isi('kode_barang')} required disabled={edit} inputMode="numeric" pattern="\d{10}" title="Isi 10 digit angka" placeholder="3100102002" />
      </FormField>
      <FormField label="Nama barang" required htmlFor="barang-nama_barang">
        <Input {...isi('nama_barang')} required placeholder="Misalnya: Laptop Lenovo ThinkPad" />
      </FormField>
      <FormField label="Merk" required htmlFor="barang-merk"><Input {...isi('merk')} required /></FormField>
      <FormField label="Tipe" required htmlFor="barang-tipe"><Input {...isi('tipe')} required /></FormField>
      <FormField label="Kondisi" required htmlFor="barang-kondisi">
        <Select {...isi('kondisi')}>{KONDISI.map((k) => <option key={k}>{k}</option>)}</Select>
      </FormField>
      <FormField label="Lokasi" htmlFor="barang-lokasi_ruangan">
        <Select {...isi('lokasi_ruangan')}>
          <option value="">Belum diisi</option>
          {RUANGAN_DEMO.map((r) => <option key={r}>{r}</option>)}
        </Select>
      </FormField>
      <FormField label="Tanggal perolehan" required htmlFor="barang-tanggal_perolehan">
        <Input {...isi('tanggal_perolehan')} type="date" required max={toIsoDate()} />
      </FormField>
      <FormField label="Nilai perolehan (Rp)" htmlFor="barang-nilai_perolehan">
        <Input {...isi('nilai_perolehan')} type="number" min="0" />
      </FormField>
      {!edit && (
        <FormField
          className="sm:col-span-2"
          label="Pemegang"
          htmlFor="barang-pegawai_nip_baru"
          hint="Boleh dikosongkan. Pemegang dapat ditetapkan nanti lewat layanan Penyerahan / Pindah Kepemilikan."
        >
          <Select {...isi('pegawai_nip_baru')}>
            <option value="">Belum Ditetapkan</option>
            {PEGAWAI_DEMO.map((p) => <option key={p.nip} value={p.nip}>{p.nama}</option>)}
          </Select>
        </FormField>
      )}
    </div>
  );
};

export default BarangFields;
