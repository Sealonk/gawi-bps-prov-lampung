import React, { useState } from 'react';
import { CheckCircle2, Download, Upload, X, XCircle } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import FileUpload from '../../../../components/ui/FileUpload';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import { pesanGalat } from '../../../../services/bmn/bmnApi';
import { cekNupTerdaftar, createBarangs } from '../../../../services/bmn/barangService';
import PilihSatker from '../../shared/PilihSatker';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';
import { bacaFileExcel, periksaFileExcel, pesanGagalBaca } from '../../shared/utils/excel';
import { KOLOM, kunciBaris, pisahkanBaris, WAJIB } from '../utils/importBarang';

const PratinjauBaris = ({ rows, gagal }) => (
  <div className="max-h-72 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700">
    <table className="w-full text-sm text-left">
      <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900 text-xs text-gray-600 dark:text-gray-300">
        <tr>
          {['Baris', 'Kode barang', 'NUP', 'Nama barang', gagal ? 'Alasan' : 'Lokasi'].map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-800 dark:text-gray-200">
        {rows.map((r) => (
          <tr key={r.nomor}>
            <td className="px-3 py-2">{r.nomor}</td>
            <td className="px-3 py-2">{r.kode_barang || '-'}</td>
            <td className="px-3 py-2">{r.nup || '-'}</td>
            <td className="px-3 py-2 min-w-40">{r.nama_barang || '-'}</td>
            <td className={`px-3 py-2 min-w-48 ${gagal ? 'text-red-700 dark:text-red-300' : ''}`}>{gagal ? r.masalah.join('; ') : r.lokasi_ruangan ?? '-'}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">Tidak ada baris.</td></tr>}
      </tbody>
    </table>
  </div>
);

/** Nomor baris hanya untuk pratinjau, tidak ikut disimpan. */
const keDataSimpan = (baris) => Object.fromEntries(KOLOM.map((k) => [k, baris[k]]));

/** Mendaftarkan barang baru dari Excel. Hanya baris terbaca yang disimpan. */
const ImportBarangPanel = ({ onClose, onTemplate }) => {
  const { profil } = useBmnPeran();
  const [satker, setSatker] = useState(profil.satker);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [hasil, setHasil] = useState(null);
  const [tab, setTab] = useState('terbaca');
  const { jalankan, proses } = useBmnAksi(
    () => createBarangs(hasil.terbaca.map(keDataSimpan), { metode: 'import', satker }),
    { onSuccess: onClose }
  );

  const tampilkan = async (baris) => {
    const pisah = pisahkanBaris(baris, await cekNupTerdaftar(kunciBaris(baris), satker));
    setHasil(pisah);
    setTab(pisah.terbaca.length > 0 ? 'terbaca' : 'tidak');
  };

  // NUP yang sudah terdaftar berbeda per satker, jadi file harus diperiksa ulang
  const gantiSatker = (kode) => {
    setSatker(kode);
    setFile(null);
    setHasil(null);
    setError('');
  };

  const handleFile = async (terpilih) => {
    setFile(terpilih);
    setError('');
    setHasil(null);
    if (!terpilih) return;
    const masalah = periksaFileExcel(terpilih);
    if (masalah) {
      setError(masalah);
      return;
    }
    try {
      await tampilkan(await bacaFileExcel(terpilih, KOLOM, WAJIB));
    } catch (err) {
      setError(err.response ? pesanGalat(err) : pesanGagalBaca(err));
    }
  };

  return (
    <div className="space-y-5">
      <PilihSatker value={satker} onChange={gantiSatker} />
      <FileUpload label="File Excel" accept=".xlsx" value={file} onChange={handleFile} error={error} helperText="Format .xlsx, maksimal 5 MB" />
      <div className="flex flex-wrap gap-2">
        <Button intent="cancel" leftIcon={<Download size={16} />} onClick={onTemplate}>Unduh Template</Button>
      </div>

      {hasil && (
        <div>
          <SummaryPillTabs
            activeKey={tab}
            onChange={setTab}
            items={[
              { key: 'terbaca', label: 'Terbaca', count: hasil.terbaca.length, variant: 'emerald', icon: <CheckCircle2 size={14} /> },
              { key: 'tidak', label: 'Tidak Terbaca', count: hasil.tidakTerbaca.length, variant: 'rose', icon: <XCircle size={14} /> },
            ]}
          />
          <PratinjauBaris rows={tab === 'terbaca' ? hasil.terbaca : hasil.tidakTerbaca} gagal={tab === 'tidak'} />
          {hasil.tidakTerbaca.length > 0 && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Baris tidak terbaca dilewati. Perbaiki di Excel, lalu unggah lagi.</p>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
        <Button intent="submit" leftIcon={<Upload size={16} />} disabled={proses || !hasil?.terbaca.length} onClick={() => jalankan()}>
          Simpan {hasil?.terbaca.length ?? 0} Barang
        </Button>
      </div>
    </div>
  );
};

export default ImportBarangPanel;
