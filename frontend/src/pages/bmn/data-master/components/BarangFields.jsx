import React from 'react';
import Input from '../../../../components/ui/Input';
import SearchableSelect from '../../../../components/ui/SearchableSelect';
import Select from '../../../../components/ui/Select';
import { KATEGORI, NILAI_KONDISI, PEGAWAI_DEMO, RUANGAN_DEMO, TIPE_BARANG } from '../../../../constants/bmnDemo';
import { toIsoDate } from '../../../../lib/dateUtils';
import { getTipeBarang } from '../../../../services/bmn/barangService';
import BerkasUpload from '../../shared/BerkasUpload';
import FormField, { TextArea } from '../../shared/FormField';
import { useBmnQuery } from '../../shared/hooks/useBmn';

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
  spesifikasi: '',
  nama_lain: '',
  foto: null,
  nota_pembelian: null,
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

/** Pesan bila tipe belum dipilih; SearchableSelect tidak ikut validasi bawaan browser. */
export const periksaTipe = (form) => (form.jenis_bmn ? null : 'Tipe / jenis barang wajib dipilih.');

/** Isian barang yang dipakai bersama oleh tambah satuan, ubah, dan tambah bulk. */
const BarangFields = ({ form, setForm, edit = false, errorTipe }) => {
  const { data: tipe = TIPE_BARANG } = useBmnQuery(['tipe-barang'], getTipeBarang);
  const isi = (field) => ({
    id: `barang-${field}`,
    value: form[field] ?? '',
    onChange: (e) => setForm((lama) => ({ ...lama, [field]: e.target.value })),
  });

  const berkas = (field) => ({ value: form[field], onChange: (value) => setForm((lama) => ({ ...lama, [field]: value })) });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Kategori" required htmlFor="barang-kategori">
        <Select {...isi('kategori')}>{KATEGORI.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select>
      </FormField>
      <FormField label="Tipe / jenis barang" required error={errorTipe}>
        <SearchableSelect
          options={tipe.map((t) => ({ value: t, label: t }))}
          value={form.jenis_bmn}
          onChange={(value) => setForm((lama) => ({ ...lama, jenis_bmn: value }))}
          placeholder="Pilih tipe barang"
        />
      </FormField>
      <FormField label="Kode barang" required htmlFor="barang-kode_barang" hint="10 digit angka">
        <Input {...isi('kode_barang')} required disabled={edit} inputMode="numeric" pattern="\d{10}" title="Isi 10 digit angka" placeholder="3100102002" />
      </FormField>
      <FormField label="Nama barang" required htmlFor="barang-nama_barang">
        <Input {...isi('nama_barang')} required placeholder="Misalnya: Laptop Lenovo ThinkPad" />
      </FormField>
      <FormField label="Merk" required htmlFor="barang-merk"><Input {...isi('merk')} required /></FormField>
      <FormField label="Model / seri (opsional)" htmlFor="barang-tipe"><Input {...isi('tipe')} placeholder="Misalnya: ThinkPad T14" /></FormField>
      <FormField className="sm:col-span-2" label="Spesifikasi (opsional)" htmlFor="barang-spesifikasi">
        <TextArea {...isi('spesifikasi')} rows={2} placeholder="Misalnya: RAM 16 GB, SSD 512 GB, layar 14 inci" />
      </FormField>
      <FormField className="sm:col-span-2" label="Nama lain / alias (opsional)" htmlFor="barang-nama_lain" hint="Pisahkan dengan koma. Ikut dicari di kolom pencarian.">
        <Input {...isi('nama_lain')} placeholder="Misalnya: notebook, komputer jinjing" />
      </FormField>
      <FormField label="Kondisi" required htmlFor="barang-kondisi">
        <Select {...isi('kondisi')}>{NILAI_KONDISI.map((k) => <option key={k}>{k}</option>)}</Select>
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
      <FormField label="Harga perolehan (Rp, opsional)" htmlFor="barang-nilai_perolehan">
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
      <BerkasUpload label="Foto barang (opsional)" jenis="foto" {...berkas('foto')} />
      <BerkasUpload label="Nota pembelian (opsional)" jenis="dokumen" {...berkas('nota_pembelian')} />
    </div>
  );
};

export default BarangFields;
