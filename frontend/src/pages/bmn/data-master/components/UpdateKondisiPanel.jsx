import React, { useState } from 'react';
import { CheckCheck, Download, RefreshCw, X } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import FileUpload from '../../../../components/ui/FileUpload';
import { getKondisiSekarang, terapkanKondisi } from '../../../../services/bmn/kondisiService';
import { showAlert } from '../../../../lib/sweetalert';
import { Badge, KondisiBadge } from '../../shared/BmnStatusBadge';
import PilihSatker from '../../shared/PilihSatker';
import { useBmnAksi, useBmnPeran, useBmnQuery } from '../../shared/hooks/useBmn';
import { bacaFileExcel, periksaFileExcel, pesanGagalBaca } from '../../shared/utils/excel';
import { bandingkanKondisi, KOLOM_KONDISI, STATUS_BANDING, unduhTemplateKondisi, WAJIB_KONDISI } from '../utils/bandingkanKondisi';

const JUDUL = ['Pilih', 'Kode / NUP', 'Nama Barang', 'Kondisi di GAWI', 'Kondisi di File Import', 'Status Perubahan'];

const TabelBanding = ({ hasil, dipilih, onToggle }) => (
  <div className="max-h-80 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700">
    <table className="w-full text-sm text-left">
      <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-900 text-xs text-gray-600 dark:text-gray-300">
        <tr>{JUDUL.map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-800 dark:text-gray-200">
        {hasil.map((r) => {
          const status = STATUS_BANDING[r.status];
          return (
            <tr key={r.nomor}>
              <td className="px-3 py-2">
                <input type="checkbox" aria-label={`Pilih ${r.kunci}`} className="size-4 accent-[var(--color-primary)]" disabled={!status.bisa} checked={dipilih.includes(r.nomor)} onChange={() => onToggle(r.nomor)} />
              </td>
              <td className="px-3 py-2 whitespace-nowrap">{r.kunci}</td>
              <td className="px-3 py-2 min-w-44">{r.nama_barang}</td>
              <td className="px-3 py-2">{r.kondisi_gawi ? <KondisiBadge kondisi={r.kondisi_gawi} /> : '-'}</td>
              <td className="px-3 py-2">{r.kondisi_file ? <KondisiBadge kondisi={r.kondisi_file} /> : r.teks_file || '-'}</td>
              <td className="px-3 py-2 min-w-44">
                <Badge warna={status.warna}>{status.label}</Badge>
                {(r.masalah ?? status.keterangan) && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{r.masalah ?? status.keterangan}</p>}
              </td>
            </tr>
          );
        })}
        {hasil.length === 0 && <tr><td colSpan={JUDUL.length} className="px-3 py-8 text-center text-gray-500">File tidak berisi data.</td></tr>}
      </tbody>
    </table>
  </div>
);

/** Menyamakan kondisi barang dengan file dari SAKTI. Hanya kolom kondisi yang berubah. */
const UpdateKondisiPanel = ({ onClose }) => {
  const { profil } = useBmnPeran();
  const [satker, setSatker] = useState(profil.satker);
  const { data: sekarang, isError } = useBmnQuery(['kondisi-sekarang', satker], () => getKondisiSekarang(satker), { placeholderData: undefined });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [hasil, setHasil] = useState(null);
  const [dipilih, setDipilih] = useState([]);
  const { jalankan, proses } = useBmnAksi(terapkanKondisi, { onSuccess: onClose });
  const otomatis = (hasil ?? []).filter((r) => STATUS_BANDING[r.status].otomatis).map((r) => r.nomor);

  const tampilkan = (baris) => {
    setHasil(bandingkanKondisi(baris, sekarang));
    setDipilih([]);
  };

  const gantiSatker = (kode) => {
    setSatker(kode);
    setFile(null);
    setHasil(null);
    setError('');
  };

  const handleFile = async (terpilih) => {
    setFile(terpilih);
    setHasil(null);
    setError((terpilih && periksaFileExcel(terpilih)) || '');
    if (!terpilih || periksaFileExcel(terpilih)) return;
    try {
      tampilkan(await bacaFileExcel(terpilih, KOLOM_KONDISI, WAJIB_KONDISI));
    } catch (err) {
      setError(pesanGagalBaca(err));
    }
  };

  const handleTemplate = async () => {
    try {
      await unduhTemplateKondisi(sekarang);
    } catch (err) {
      console.error('Template kondisi gagal dibuat:', err);
      showAlert.error('Template gagal dibuat. Silakan coba lagi.');
    }
  };

  const toggle = (nomor) => setDipilih((lama) => (lama.includes(nomor) ? lama.filter((n) => n !== nomor) : [...lama, nomor]));
  const terapkan = (nomor) =>
    jalankan(hasil.filter((r) => nomor.includes(r.nomor)).map((r) => ({ id: r.id, kondisi: r.kondisi_file })));

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600 dark:text-gray-300">
        File berisi kolom Kode Barang, NUP, dan Kondisi. Hanya kondisi yang berubah; pemegang dan lokasi tetap.
      </p>
      <PilihSatker value={satker} onChange={gantiSatker} />
      {isError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">Data barang gagal dimuat. Tutup lalu buka lagi jendela ini.</p>}
      {sekarang?.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Belum ada barang di satker ini, jadi belum ada kondisi yang dapat diperbarui.</p>}
      {sekarang?.length > 0 && <FileUpload label="File Excel" accept=".xlsx" value={file} onChange={handleFile} error={error} helperText="Format .xlsx, maksimal 5 MB" />}
      <div className="flex flex-wrap gap-2">
        <Button intent="cancel" leftIcon={<Download size={16} />} disabled={!sekarang?.length} onClick={handleTemplate}>Unduh Kondisi Sekarang</Button>
      </div>

      {hasil && <TabelBanding hasil={hasil} dipilih={dipilih} onToggle={toggle} />}
      {hasil && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          &quot;Setujui Semua&quot; hanya menerapkan {otomatis.length} baris berstatus Berubah. Baris lain dapat dicentang satu per satu.
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
        <Button intent="edit" leftIcon={<RefreshCw size={16} />} disabled={proses || dipilih.length === 0} onClick={() => terapkan(dipilih)}>Terapkan yang Dipilih ({dipilih.length})</Button>
        <Button intent="submit" leftIcon={<CheckCheck size={16} />} disabled={proses || otomatis.length === 0} onClick={() => terapkan(otomatis)}>Setujui Semua ({otomatis.length})</Button>
      </div>
    </div>
  );
};

export default UpdateKondisiPanel;
