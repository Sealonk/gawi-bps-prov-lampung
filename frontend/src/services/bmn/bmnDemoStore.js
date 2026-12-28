import { buatDataAwal } from './seed/index.js';
import { PERAN, PROFIL_PERAN } from '../../constants/bmnDemo.js';
import { kosongkanBerkas } from './berkasService.js';

/**
 * Penyimpanan data contoh BMN di browser (localStorage). Tidak ada data yang dikirim ke server.
 * Naikkan VERSI bila bentuk data berubah agar data lama dibuang.
 */
const VERSI = 3;
const PREFIX_DATA = 'gawi_bmn_demo_v';
const KEY_DATA = `${PREFIX_DATA}${VERSI}`;
const KEY_PERAN = 'gawi_bmn_demo_peran';

const storage = typeof localStorage === 'undefined' ? null : localStorage;
const listeners = new Set();

const baca = (key) => {
  try {
    return JSON.parse(storage?.getItem(key) ?? 'null');
  } catch {
    // Data rusak dianggap kosong agar demo tetap bisa dibuka
    return null;
  }
};

const tulis = (key, value) => {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Data demo BMN tidak tersimpan di browser:', error);
  }
};

// Data dan berkas unggahan dari versi sebelumnya dibuang agar tidak menumpuk di browser
if (storage) {
  const lama = Object.keys(storage).filter((key) => key.startsWith(PREFIX_DATA) && key !== KEY_DATA);
  lama.forEach((key) => storage.removeItem(key));
  if (lama.length > 0) kosongkanBerkas();
}

const peranTersimpan = baca(KEY_PERAN);
let snapshot = {
  peran: PROFIL_PERAN[peranTersimpan] ? peranTersimpan : PERAN.ADMIN_BMN,
  data: baca(KEY_DATA) ?? buatDataAwal(),
};

const terbitkan = (next) => {
  snapshot = next;
  listeners.forEach((listener) => listener());
};

// Perubahan dari tab lain diikuti agar kedua tab tidak saling menimpa
if (typeof window !== 'undefined') {
  window.addEventListener('storage', ({ key }) => {
    if (key === KEY_DATA) terbitkan({ ...snapshot, data: baca(KEY_DATA) ?? snapshot.data });
  });
}

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = () => snapshot;
export const getData = () => snapshot.data;
export const getPeran = () => snapshot.peran;
export const getProfil = () => PROFIL_PERAN[snapshot.peran];

/**
 * Menjalankan perubahan data seperti transaksi: bila `mutator` melempar error,
 * tidak ada perubahan yang tersimpan.
 */
export const ubahData = (mutator) => {
  const salinan = structuredClone(snapshot.data);
  const hasil = mutator(salinan);
  tulis(KEY_DATA, salinan);
  terbitkan({ ...snapshot, data: salinan });
  return structuredClone(hasil);
};

export const setPeran = (peran) => {
  if (!PROFIL_PERAN[peran]) return;
  tulis(KEY_PERAN, peran);
  terbitkan({ ...snapshot, peran });
};

export const resetData = () => {
  kosongkanBerkas();
  const data = buatDataAwal();
  tulis(KEY_DATA, data);
  terbitkan({ ...snapshot, data });
};
