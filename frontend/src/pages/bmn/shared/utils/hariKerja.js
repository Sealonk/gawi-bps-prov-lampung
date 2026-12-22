import { parseLocalDate, toIsoDate } from '../../../../lib/dateUtils.js';
import { HARI_LIBUR, POSISI, SLA_HARI_KERJA } from '../../../../constants/bmnDemo.js';

const isHariKerja = (date, libur) =>
  date.getDay() !== 0 && date.getDay() !== 6 && !libur.includes(toIsoDate(date));

/**
 * Menghitung hari kerja yang sudah lewat. Hari pengajuan sendiri tidak dihitung.
 */
export const hitungHariKerja = (mulai, sampai = new Date(), libur = HARI_LIBUR) => {
  const akhir = parseLocalDate(sampai);
  const kursor = parseLocalDate(mulai);
  if (!kursor || !akhir) return 0;

  let jumlah = 0;
  kursor.setDate(kursor.getDate() + 1);
  while (kursor <= akhir) {
    if (isHariKerja(kursor, libur)) jumlah += 1;
    kursor.setDate(kursor.getDate() + 1);
  }
  return jumlah;
};

/** Mundur sejumlah hari kerja dari tanggal acuan (dipakai untuk data contoh). */
export const mundurHariKerja = (jumlah, dari = new Date()) => {
  const kursor = new Date(dari);
  let sisa = jumlah;
  while (sisa > 0) {
    if (isHariKerja(kursor, HARI_LIBUR)) sisa -= 1;
    kursor.setDate(kursor.getDate() - 1);
  }
  return kursor;
};

/**
 * Ringkasan SLA sebuah tiket. Draft dan barang yang sedang dipinjam tidak dihitung.
 */
export const hitungSla = (tiket, sekarang = new Date()) => {
  const selesai = tiket.posisi === POSISI.SELESAI;
  const dihitung = Boolean(tiket.diajukan_pada) && ![POSISI.DRAFT, POSISI.DIPINJAM].includes(tiket.posisi);
  const hari = dihitung
    ? hitungHariKerja(tiket.diajukan_pada, selesai ? tiket.selesai_pada : sekarang)
    : null;
  const posisiTerakhir = tiket.riwayat_posisi?.at(-1);
  return {
    hari,
    hari_di_posisi: posisiTerakhir ? hitungHariKerja(posisiTerakhir.pada, sekarang) : 0,
    lewat: dihitung && !selesai && hari > SLA_HARI_KERJA,
  };
};
