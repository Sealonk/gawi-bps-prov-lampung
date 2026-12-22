import React from 'react';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { JENIS, PEGAWAI_DEMO } from '../../../../constants/bmnDemo';
import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils';
import FormField from '../../shared/FormField';
import { useBmnPeran } from '../../shared/hooks/useBmn';

/** Nomor, tanggal, dan pemohon terisi otomatis. Hanya Admin BMN yang dapat mengganti pemohon. */
const PemohonSection = ({ form, ubah, nomor, error }) => {
  const { bisa } = useBmnPeran();

  const handlePemohon = (e) => {
    const pegawai = PEGAWAI_DEMO.find((p) => p.nip === e.target.value);
    // Pinjaman aktif berbeda untuk tiap pemohon, jadi pilihan barang pengembalian dikosongkan
    const reset = form.jenis_pengajuan === JENIS.PENGEMBALIAN ? { daftar_barang_ids: [], kondisi_kembali: {} } : {};
    ubah({ pemohon_nama: pegawai.nama, pemohon_nip_baru: pegawai.nip, ...reset });
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <FormField label="Nama pemohon" required htmlFor="pemohon" error={error}>
        {bisa('ganti_pemohon') ? (
          <Select id="pemohon" value={form.pemohon_nip_baru} onChange={handlePemohon}>
            {PEGAWAI_DEMO.map((p) => <option key={p.nip} value={p.nip}>{p.nama}</option>)}
          </Select>
        ) : (
          <Input id="pemohon" value={form.pemohon_nama} disabled />
        )}
      </FormField>
      <FormField label="NIP" htmlFor="pemohon-nip"><Input id="pemohon-nip" value={form.pemohon_nip_baru} disabled /></FormField>
      <FormField label="Nomor pengajuan" htmlFor="nomor" hint="Terisi otomatis"><Input id="nomor" value={nomor} disabled /></FormField>
      <FormField label="Tanggal mulai" htmlFor="tanggal-mulai" hint="Terisi otomatis, hari ini">
        <Input id="tanggal-mulai" value={formatTanggalIndo(toIsoDate())} disabled />
      </FormField>
    </div>
  );
};

export default PemohonSection;
