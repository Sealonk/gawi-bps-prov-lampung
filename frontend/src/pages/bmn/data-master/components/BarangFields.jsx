import React from 'react';
import Input from '../../../../components/ui/Input';
import SearchableSelect from '../../../../components/ui/SearchableSelect';
import Select from '../../../../components/ui/Select';
import { KATEGORI, NILAI_KONDISI, TIPE_BARANG } from '../../../../constants/bmn';
import { toIsoDate } from '../../../../lib/dateUtils';
import { getTipeBarang } from '../../../../services/bmn/barangService';
import BerkasUpload from '../../shared/BerkasUpload';
import FormField, { TextArea } from '../../shared/FormField';
import PilihPegawai from '../../shared/PilihPegawai';
import PilihRuangan from '../../shared/PilihRuangan';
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
  ruangan_id: '',
  pegawai_nip_baru: '',
  software: [],
  spesifikasi: '',
  nama_lain: '',
  foto: null,
  nota_pembelian: null,
};

/** Mengubah isian form menjadi data barang siap kirim. */
export const keDataBarang = ({ foto, nota_pembelian: nota, ...form }) => ({
  ...form,
  nup: Number(form.nup),
  nilai_perolehan: Number(form.nilai_perolehan) || 0,
  ruangan_id: form.ruangan_id || null,
  pegawai_nip_baru: form.pegawai_nip_baru || null,
  software: form.kategori === 'tik' ? form.software : [],
  foto_id: foto?.id ?? null,
  nota_pembelian_id: nota?.id ?? null,
});

/** Pesan bila tipe belum dipilih; SearchableSelect tidak ikut validasi bawaan browser. */
export const periksaTipe = (form) => (form.jenis_bmn ? null : 'Tipe / jenis barang wajib dipilih.');

/**
 * Isian barang yang dipakai bersama oleh tambah satuan, ubah, dan tambah bulk.
 *
 * @param {Object} [errors] - Pesan server per isian
 * @param {string} satker - Pembatas pilihan ruangan dan pemegang
 * @param {Object} [barang] - Data barang yang sedang diubah
 */
const BarangFields = ({ form, setForm, errors = {}, satker, barang }) => {
  const edit = Boolean(barang);
  // Lokasi dari import bisa berupa teks yang belum tertaut ke Master Ruangan
  const lokasiTeks = barang && !barang.ruangan_id ? barang.lokasi_ruangan : null;
  const { data: tipe = TIPE_BARANG } = useBmnQuery(['tipe-barang'], getTipeBarang);
  const isi = (field) => ({
    id: `barang-${field}`,
    value: form[field] ?? '',
    onChange: (e) => setForm((lama) => ({ ...lama, [field]: e.target.value })),
  });

  const ganti = (field) => (value) => setForm((lama) => ({ ...lama, [field]: value }));
  const berkas = (field, error) => ({ value: form[field], onChange: ganti(field), error });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Kategori" required htmlFor="barang-kategori">
        <Select {...isi('kategori')}>{KATEGORI.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select>
      </FormField>
      <FormField label="Tipe / jenis barang" required error={errors.jenis_bmn}>
        <SearchableSelect
          options={tipe.map((t) => ({ value: t, label: t }))}
          value={form.jenis_bmn}
          onChange={ganti('jenis_bmn')}
          placeholder="Pilih tipe barang"
        />
      </FormField>
      <FormField label="Kode barang" required htmlFor="barang-kode_barang" error={errors.kode_barang} hint="10 digit angka">
        <Input {...isi('kode_barang')} required disabled={edit} inputMode="numeric" pattern="\d{10}" title="Isi 10 digit angka" placeholder="3100102002" />
      </FormField>
      <FormField label="Nama barang" required htmlFor="barang-nama_barang" error={errors.nama_barang}>
        <Input {...isi('nama_barang')} required placeholder="Misalnya: Laptop Lenovo ThinkPad" />
      </FormField>
      <FormField label="Merk" required htmlFor="barang-merk" error={errors.merk}><Input {...isi('merk')} required /></FormField>
      <FormField label="Model / seri (opsional)" htmlFor="barang-tipe" error={errors.tipe}><Input {...isi('tipe')} placeholder="Misalnya: ThinkPad T14" /></FormField>
      <FormField className="sm:col-span-2" label="Spesifikasi (opsional)" htmlFor="barang-spesifikasi" error={errors.spesifikasi}>
        <TextArea {...isi('spesifikasi')} rows={2} placeholder="Misalnya: RAM 16 GB, SSD 512 GB, layar 14 inci" />
      </FormField>
      <FormField className="sm:col-span-2" label="Nama lain / alias (opsional)" htmlFor="barang-nama_lain" error={errors.nama_lain} hint="Pisahkan dengan koma. Ikut dicari di kolom pencarian.">
        <Input {...isi('nama_lain')} placeholder="Misalnya: notebook, komputer jinjing" />
      </FormField>
      <FormField label="Kondisi" required htmlFor="barang-kondisi" error={errors.kondisi}>
        <Select {...isi('kondisi')}>{NILAI_KONDISI.map((k) => <option key={k}>{k}</option>)}</Select>
      </FormField>
      <FormField label="Lokasi" htmlFor="barang-ruangan_id" error={errors.ruangan_id}>
        <PilihRuangan
          id="barang-ruangan_id"
          value={form.ruangan_id}
          onChange={ganti('ruangan_id')}
          satker={satker}
          teksKosong={lokasiTeks ? `${lokasiTeks} (belum ada di Master Ruangan)` : undefined}
          labelTerpilih={barang?.lokasi_ruangan}
        />
      </FormField>
      <FormField label="Tanggal perolehan" required htmlFor="barang-tanggal_perolehan" error={errors.tanggal_perolehan}>
        <Input {...isi('tanggal_perolehan')} type="date" required max={toIsoDate()} />
      </FormField>
      <FormField label="Harga perolehan (Rp, opsional)" htmlFor="barang-nilai_perolehan" error={errors.nilai_perolehan}>
        <Input {...isi('nilai_perolehan')} type="number" min="0" />
      </FormField>
      {!edit && (
        <FormField
          className="sm:col-span-2"
          label="Pemegang"
          error={errors.pegawai_nip_baru}
          hint="Boleh dikosongkan. Pemegang dapat ditetapkan nanti lewat layanan Penyerahan / Pindah Kepemilikan."
        >
          <PilihPegawai value={form.pegawai_nip_baru} onChange={ganti('pegawai_nip_baru')} satker={satker} teksKosong="Belum Ditetapkan" />
        </FormField>
      )}
      <BerkasUpload label="Foto barang (opsional)" jenis="foto" {...berkas('foto', errors.foto_id)} />
      <BerkasUpload label="Nota pembelian (opsional)" jenis="dokumen" {...berkas('nota_pembelian', errors.nota_pembelian_id)} />
    </div>
  );
};

export default BarangFields;
