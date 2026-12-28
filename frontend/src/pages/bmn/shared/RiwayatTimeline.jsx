import React, { useState } from 'react';
import Input from '../../../components/ui/Input';
import FormField from './FormField';
import { formatTanggalIndo } from '../../../lib/dateUtils';

const LABEL_AKTIVITAS = {
  registrasi_awal: 'Barang didaftarkan',
  kondisi_berkala: 'Kondisi diperbarui',
  mutasi_pemegang: 'Ganti pemegang',
  perpindahan_lokasi: 'Barang berpindah',
  peminjaman: 'Dipinjam',
  pengembalian: 'Dikembalikan',
  pemeliharaan: 'Perbaikan',
  rekomendasi_ti: 'Rekomendasi Tim TI',
  serah_kembali: 'Diserahkan kembali',
  usulan_penghapusan: 'Usulan penghapusan',
  data_master: 'Data master diperbarui',
  penghapusan: 'Dihapuskan',
};

const Perubahan = ({ r }) => {
  const bagian = [];
  if (r.kondisi_sebelum && r.kondisi_sebelum !== r.kondisi_sesudah) bagian.push(`Kondisi: ${r.kondisi_sebelum} menjadi ${r.kondisi_sesudah}`);
  if (r.pemegang_sesudah_nama) bagian.push(`Pemegang: ${r.pemegang_sesudah_nama}`);
  if (r.lokasi_ruangan) bagian.push(r.lokasi_ruangan);
  return <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{bagian.join(' · ')}</p>;
};

/** Histori lengkap sebuah barang dengan filter rentang waktu, terbaru di atas. */
const RiwayatTimeline = ({ riwayats = [] }) => {
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');

  const tampil = riwayats
    .filter((r) => (!dari || r.tanggal_pencatatan >= dari) && (!sampai || r.tanggal_pencatatan <= sampai))
    .sort((a, b) => b.tanggal_pencatatan.localeCompare(a.tanggal_pencatatan) || b.id - a.id);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 max-w-md mb-4">
        <FormField label="Dari tanggal" htmlFor="riwayat-dari">
          <Input id="riwayat-dari" type="date" value={dari} max={sampai || undefined} onChange={(e) => setDari(e.target.value)} />
        </FormField>
        <FormField label="Sampai tanggal" htmlFor="riwayat-sampai">
          <Input id="riwayat-sampai" type="date" value={sampai} min={dari || undefined} onChange={(e) => setSampai(e.target.value)} />
        </FormField>
      </div>

      {tampil.length === 0 && (
        <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">Tidak ada histori pada rentang waktu ini.</p>
      )}
      <ol className="border-l-2 border-gray-200 dark:border-gray-700 ml-1.5 space-y-4">
        {tampil.map((r) => (
          <li key={r.id} className="relative pl-5">
            <span className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-primary ring-4 ring-white dark:ring-gray-800" />
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{LABEL_AKTIVITAS[r.jenis_aktivitas] ?? r.jenis_aktivitas}</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{r.catatan}</p>
            <Perubahan r={r} />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {formatTanggalIndo(r.tanggal_pencatatan)}, dicatat {r.dicatat_oleh}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default RiwayatTimeline;
