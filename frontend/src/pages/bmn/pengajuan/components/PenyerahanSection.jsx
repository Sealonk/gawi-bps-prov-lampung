import React from 'react';
import { Info } from 'lucide-react';
import Select from '../../../../components/ui/Select';
import { PEGAWAI_DEMO, RUANGAN_DEMO } from '../../../../constants/bmnDemo';
import FormField from '../../shared/FormField';

// TODO(konfirmasi tim BMN #2): nama final layanan "Penyerahan" atau "Pindah Kepemilikan".
const PenyerahanSection = ({ form, ubah, errors }) => {
  const handlePemegang = (e) => {
    const pegawai = PEGAWAI_DEMO.find((p) => p.nip === e.target.value);
    ubah({ target_pemegang_nip: pegawai?.nip ?? '', target_pemegang_nama: pegawai?.nama ?? '' });
  };

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
        <Info size={18} className="shrink-0 mt-0.5" />
        <span>Layanan ini untuk perpindahan <strong>permanen, lebih dari 1 bulan</strong>. Bila barang hanya dipakai sementara dan akan dikembalikan, pilih Peminjaman.</span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Pemegang baru" required htmlFor="target-pemegang" error={errors.target_pemegang_nip} hint="Bila hanya pindah lokasi, pilih pemegang yang sekarang.">
          <Select id="target-pemegang" value={form.target_pemegang_nip} onChange={handlePemegang}>
            <option value="">Pilih pegawai</option>
            {PEGAWAI_DEMO.map((p) => <option key={p.nip} value={p.nip}>{p.nama}</option>)}
          </Select>
        </FormField>
        <FormField label="Lokasi baru" htmlFor="target-lokasi">
          <Select id="target-lokasi" value={form.target_lokasi} onChange={(e) => ubah({ target_lokasi: e.target.value })}>
            <option value="">Lokasi tidak berubah</option>
            {RUANGAN_DEMO.map((r) => <option key={r}>{r}</option>)}
          </Select>
        </FormField>
      </div>
    </div>
  );
};

export default PenyerahanSection;
