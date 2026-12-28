import React from 'react';
import BerkasUpload from '../../shared/BerkasUpload';

/** Dua foto bukti yang wajib ada pada setiap pengajuan perbaikan. */
const FotoPerbaikanSection = ({ form, ubah, errors }) => (
  <div className="grid gap-4 sm:grid-cols-2">
    <BerkasUpload label="Foto barang / kerusakan" required jenis="foto" value={form.foto_barang} onChange={(foto_barang) => ubah({ foto_barang })} error={errors.foto_barang} />
    <BerkasUpload label="Foto stiker NUP" required jenis="foto" hint="Nomor NUP harus terbaca" value={form.foto_nup} onChange={(foto_nup) => ubah({ foto_nup })} error={errors.foto_nup} />
  </div>
);

export default FotoPerbaikanSection;
