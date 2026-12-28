import { mundurHariKerja } from '../../../pages/bmn/shared/utils/hariKerja.js';

const JAM = [8, 9, 10, 13, 14, 15];

/**
 * Waktu sekian hari kerja lalu pada jam kantor, sehingga jejak audit memuat jam yang wajar.
 * `variasi` membedakan jam antar kejadian. Kejadian hari ini memakai waktu sekarang.
 */
export const waktuKerja = (hariKerjaLalu, variasi = 0) => {
  const waktu = mundurHariKerja(hariKerjaLalu);
  if (hariKerjaLalu === 0) return waktu.toISOString();
  while (waktu.getDay() === 0 || waktu.getDay() === 6) waktu.setDate(waktu.getDate() - 1);
  waktu.setHours(JAM[variasi % JAM.length], (variasi * 17 + 12) % 60, 0, 0);
  return waktu.toISOString();
};
