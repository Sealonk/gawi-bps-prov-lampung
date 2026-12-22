import React, { useState } from 'react';
import { Plus, QrCode, Search, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { getBarangByIds, getBarangs } from '../../../../services/bmn/barangService';
import { showAlert } from '../../../../lib/sweetalert';
import FormField from '../../shared/FormField';
import QrScannerModal from '../../shared/QrScannerModal';
import { KondisiBadge } from '../../shared/BmnStatusBadge';
import { useBmnQuery, useDebounce } from '../../shared/hooks/useBmn';

const HasilCari = ({ hasil, ids, jenis, onPilih }) => (
  <ul className="mt-2 max-h-72 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700">
    {hasil.map((b) => {
      const alasan = ids.includes(b.id) ? 'Sudah dipilih.' : b.larangan[jenis];
      return (
        <li key={b.id}>
          <button
            type="button"
            disabled={Boolean(alasan)}
            onClick={() => onPilih(b)}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700/50 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer"
          >
            <span className={alasan ? 'opacity-60' : ''}>
              <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</span>
              <span className="block text-xs text-gray-600 dark:text-gray-300">{b.kode_barang}, NUP {b.nup}</span>
            </span>
            {alasan
              ? <span className="text-xs text-right text-amber-800 dark:text-amber-300 max-w-48">{alasan}</span>
              : <Plus size={18} className="shrink-0 text-primary" />}
          </button>
        </li>
      );
    })}
    {hasil.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">Barang tidak ditemukan.</li>}
  </ul>
);

const BarangTerpilih = ({ barang: b, onHapus }) => (
  <li className="px-4 py-3 flex items-start justify-between gap-3">
    <div className="grid flex-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-4 text-sm">
      <p>
        <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</span>
        <span className="block text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</span>
      </p>
      <p><span className="block text-xs text-gray-500 dark:text-gray-400">Kategori, merk, tipe</span>{b.kategori === 'tik' ? 'TIK' : 'Non-TIK'}, {b.merk} {b.tipe}</p>
      <p><span className="block text-xs text-gray-500 dark:text-gray-400">Pemegang</span>{b.nama_pengguna ?? 'Belum Ditetapkan'}</p>
      <div className="self-center"><KondisiBadge kondisi={b.kondisi} /></div>
    </div>
    <Button type="button" intent="delete" className="text-action-delete mt-1" aria-label={`Hapus ${b.nama_barang} NUP ${b.nup}`} leftIcon={<Trash2 size={18} />} onClick={onHapus} />
  </li>
);

/** Memilih barang dengan mengetik kode/NUP atau scan QR. Data barang terisi otomatis. */
const BarangPicker = ({ jenis, banyak, ids, onChange, error }) => {
  const [cari, setCari] = useState('');
  const [scan, setScan] = useState(false);
  const kata = useDebounce(cari.trim());
  const { data: hasil } = useBmnQuery(['barang-cari', kata], () => getBarangs({ search: kata, per_page: 20 }), { enabled: kata.length > 0 });
  const { data: terpilih = [] } = useBmnQuery(['barang-ids', ids], () => getBarangByIds(ids), { enabled: ids.length > 0 });

  const pilih = (barang) => {
    onChange(banyak ? [...ids, barang.id] : [barang.id]);
    setCari('');
  };

  const handleScan = (cocok) => {
    const bisa = cocok.filter((b) => !b.larangan[jenis] && !ids.includes(b.id));
    if (cocok.length > 1) {
      // NUP saja dapat cocok dengan beberapa barang; biarkan pengguna memilih dari daftar
      setCari(String(cocok[0].nup));
      return;
    }
    if (bisa.length === 0) {
      showAlert.warning('Barang tidak dapat dipilih', ids.includes(cocok[0].id) ? 'Barang sudah dipilih.' : cocok[0].larangan[jenis]);
      return;
    }
    pilih(bisa[0]);
  };

  return (
    <div>
      <FormField
        label={banyak ? 'Pilih barang (boleh lebih dari satu)' : 'Pilih barang (satu barang)'}
        required
        htmlFor="cari-barang"
        error={error}
      >
        <div className="flex gap-2">
          <div className="flex-1">
            <Input id="cari-barang" leftIcon={<Search size={16} />} value={cari} onChange={(e) => setCari(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} placeholder="Ketik kode barang, NUP, atau nama" autoComplete="off" />
          </div>
          <Button type="button" intent="view" leftIcon={<QrCode size={18} />} onClick={() => setScan(true)}>Scan QR</Button>
        </div>
      </FormField>

      {kata && cari.trim() && hasil && <HasilCari hasil={hasil.data} ids={ids} jenis={jenis} onPilih={pilih} />}

      {ids.length > 0 && (
        <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white">
          {terpilih.filter((b) => ids.includes(b.id)).map((b) => (
            <BarangTerpilih key={b.id} barang={b} onHapus={() => onChange(ids.filter((id) => id !== b.id))} />
          ))}
        </ul>
      )}

      {scan && <QrScannerModal isOpen onClose={() => setScan(false)} onBarang={handleScan} />}
    </div>
  );
};

export default BarangPicker;
