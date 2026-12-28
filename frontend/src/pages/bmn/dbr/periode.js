import { formatTanggalIndo, toIsoDate } from '../../../lib/dateUtils.js';

const ROMAWI = ['I', 'II', 'III', 'IV'];
const POLA = /^(\d{4})-(?:T([1-4])|(0[1-9]|1[0-2]))$/;

const bacaPeriode = (periode) => {
  const cocok = POLA.exec(periode ?? '');
  if (!cocok) return null;
  const [, tahun, triwulan, bulan] = cocok;
  return { tahun, triwulan: Number(triwulan) || null, bulan };
};

export const periodeValid = (periode) => Boolean(bacaPeriode(periode));

/** "2026-T2" menjadi "Triwulan II 2026", dan "2026-06" menjadi "Juni 2026". */
export const labelPeriode = (periode) => {
  const p = bacaPeriode(periode);
  if (!p) return periode ?? '-';
  if (p.triwulan) return `Triwulan ${ROMAWI[p.triwulan - 1]} ${p.tahun}`;
  return formatTanggalIndo(`${periode}-01`, { month: 'long', year: 'numeric' });
};

const duaDigit = (angka) => String(angka).padStart(2, '0');

/** Bulan pertama periode (`YYYY-MM`), untuk memeriksa apakah periode sudah dimulai. */
export const awalPeriode = (periode) => {
  const p = bacaPeriode(periode);
  return p.triwulan ? `${p.tahun}-${duaDigit(p.triwulan * 3 - 2)}` : periode;
};

/** Kunci urut menurut bulan terakhir; triwulan setelah bulan terakhirnya. */
export const urutanPeriode = (periode) => {
  const p = bacaPeriode(periode);
  return p?.triwulan ? `${p.tahun}-${duaDigit(p.triwulan * 3)}T` : periode;
};

/** Triwulan yang sedang berjalan dan beberapa sebelumnya, terbaru lebih dulu. */
export const pilihanTriwulan = (jumlah = 8, hariIni = toIsoDate()) => {
  const [tahun, bulan] = hariIni.split('-').map(Number);
  const sekarang = tahun * 4 + Math.ceil(bulan / 3) - 1;
  return Array.from({ length: jumlah }, (_, i) => `${Math.floor((sekarang - i) / 4)}-T${((sekarang - i) % 4) + 1}`);
};
