import React from 'react';
import { Info } from 'lucide-react';
import { getBarangByIds } from '../../../../services/bmn/barangService';
import FormField from '../../shared/FormField';
import PilihPegawai from '../../shared/PilihPegawai';
import PilihRuangan from '../../shared/PilihRuangan';
import { useBmnPeran, useBmnQuery } from '../../shared/hooks/useBmn';

// TODO(konfirmasi tim BMN #2): nama final layanan "Penyerahan" atau "Pindah Kepemilikan".
const PenyerahanSection = ({ form, ubah, errors }) => {
  const { profil } = useBmnPeran();
  const ids = form.daftar_barang_ids;
  const { data: barangs } = useBmnQuery(['barang-ids', ids], () => getBarangByIds(ids), { enabled: ids.length > 0 });
  // Ruangan tujuan harus berada di satker barang yang diserahkan
  const satker = barangs?.find((b) => ids.includes(b.id))?.satuan_kerja_kode ?? profil.satker;

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
        <Info size={18} className="shrink-0 mt-0.5" />
        <span>Layanan ini untuk perpindahan <strong>permanen, lebih dari 1 bulan</strong>. Bila barang hanya dipakai sementara dan akan dikembalikan, pilih Peminjaman.</span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Pemegang baru" required htmlFor="target-pemegang" error={errors.target_pemegang_nip} hint="Bila hanya pindah lokasi, pilih pemegang yang sekarang.">
          <PilihPegawai
            value={form.target_pemegang_nip}
            nama={form.target_pemegang_nama}
            onChange={(nip, nama) => ubah({ target_pemegang_nip: nip, target_pemegang_nama: nama })}
          />
        </FormField>
        <FormField label="Lokasi baru" htmlFor="target-lokasi" error={errors.target_ruangan_id}>
          <PilihRuangan
            id="target-lokasi"
            value={form.target_ruangan_id}
            onChange={(target_ruangan_id) => ubah({ target_ruangan_id })}
            satker={satker}
            teksKosong="Lokasi tidak berubah"
          />
        </FormField>
      </div>
    </div>
  );
};

export default PenyerahanSection;
