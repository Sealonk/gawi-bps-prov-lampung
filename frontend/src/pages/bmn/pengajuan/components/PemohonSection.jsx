import React from 'react';
import Input from '../../../../components/ui/Input';
import { JENIS } from '../../../../constants/bmn';
import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils';
import FormField from '../../shared/FormField';
import PilihPegawai from '../../shared/PilihPegawai';
import { useBmnPeran } from '../../shared/hooks/useBmn';

/** Nomor, tanggal, dan pemohon terisi otomatis. Hanya Admin BMN yang dapat mengganti pemohon. */
const PemohonSection = ({ form, ubah, nomor, error }) => {
  const { bisa, profil } = useBmnPeran();

  const handlePemohon = (nip, nama) => {
    // Pinjaman aktif berbeda untuk tiap pemohon, jadi pilihan barang pengembalian dikosongkan
    const reset = form.jenis_pengajuan === JENIS.PENGEMBALIAN ? { daftar_barang_ids: [], kondisi_kembali: {} } : {};
    ubah({ pemohon_nama: nama || profil.nama, pemohon_nip_baru: nip, ...reset });
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <FormField label="Nama pemohon" required htmlFor="pemohon" error={error}>
        {bisa('ganti_pemohon') ? (
          <PilihPegawai
            value={form.pemohon_nip_baru}
            nama={form.pemohon_nama}
            onChange={handlePemohon}
            // Akun tanpa data pegawai tetap dapat mengajukan atas namanya sendiri
            teksKosong={profil.nip ? undefined : `${profil.nama} (akun ini)`}
          />
        ) : (
          <Input id="pemohon" value={form.pemohon_nama} disabled />
        )}
      </FormField>
      <FormField label="NIP" htmlFor="pemohon-nip"><Input id="pemohon-nip" value={form.pemohon_nip_baru || '-'} disabled /></FormField>
      <FormField label="Nomor pengajuan" htmlFor="nomor" hint="Terisi otomatis"><Input id="nomor" value={nomor} placeholder="Dibuat saat draft tersimpan" disabled /></FormField>
      <FormField label="Tanggal mulai" htmlFor="tanggal-mulai" hint="Terisi otomatis, hari ini">
        <Input id="tanggal-mulai" value={formatTanggalIndo(toIsoDate())} disabled />
      </FormField>
    </div>
  );
};

export default PemohonSection;
