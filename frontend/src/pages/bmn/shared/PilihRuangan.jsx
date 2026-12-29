import React from 'react';
import { Link } from 'react-router-dom';
import Select from '../../../components/ui/Select';
import { getPilihanRuangan } from '../../../services/bmn/ruanganService';
import { useBmnPeran, useBmnQuery } from './hooks/useBmn';

/**
 * Pilihan ruangan aktif dalam satu satker.
 *
 * @param {number|string|null} value - ID ruangan
 * @param {string} [labelTerpilih] - Label ruangan terpilih, bila ruangannya mungkin sudah nonaktif
 * @param {string} [kecuali] - Label ruangan yang tidak ditawarkan, misalnya lokasi saat ini
 */
const PilihRuangan = ({ id, value, onChange, satker, teksKosong = 'Belum diisi', labelTerpilih, kecuali, required }) => {
  const { bisa } = useBmnPeran();
  const { data: ruangans, isPending, isError } = useBmnQuery(['pilihan-ruangan', satker], () => getPilihanRuangan(satker), { placeholderData: undefined });
  const nonaktif = Boolean(value) && ruangans && !ruangans.some((r) => r.id === value);
  const kosong = !isPending && !isError && ruangans.length === 0;

  return (
    <>
      <Select id={id} required={required} value={value ?? ''} disabled={isPending} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '')}>
        <option value="">{isPending ? 'Memuat ruangan...' : teksKosong}</option>
        {nonaktif && <option value={value}>{labelTerpilih ?? 'Ruangan terpilih'} (nonaktif)</option>}
        {ruangans?.filter((r) => r.label !== kecuali).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
      </Select>
      {isError && <p className="mt-1 text-xs text-red-600 dark:text-red-400">Data ruangan gagal dimuat. Coba muat ulang halaman.</p>}
      {kosong && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Belum ada ruangan.{' '}
          {bisa('data_master')
            ? <Link to="/bmn/data-master/ruangan" className="font-medium text-primary hover:underline">Tambahkan di Master Ruangan</Link>
            : 'Hubungi Admin BMN untuk menambahkannya.'}
        </p>
      )}
    </>
  );
};

export default PilihRuangan;
