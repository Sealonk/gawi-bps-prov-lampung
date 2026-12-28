/**
 * Penyimpanan isi foto dan dokumen di browser (IndexedDB), karena localStorage hanya sekitar 5 MB.
 * Data BMN hanya menyimpan keterangan berkas: `{ id, nama, ukuran, tipe }`.
 * Berkas contoh dari seed memakai `url` (file statis) atau `contoh: true` (tanpa isi).
 */
const NAMA_DB = 'gawi-bmn-demo';
const NAMA_STORE = 'berkas';
export const MAKS_BERKAS = 10 * 1024 * 1024;

const TIPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
const ATURAN = {
  foto: { ekstensi: ['jpg', 'jpeg', 'png'], label: 'JPG atau PNG' },
  pdf: { ekstensi: ['pdf'], label: 'PDF' },
  dokumen: { ekstensi: ['pdf', 'jpg', 'jpeg', 'png'], label: 'PDF, JPG, atau PNG' },
};

export const terimaBerkas = (jenis) => ATURAN[jenis].ekstensi.map((e) => `.${e}`).join(',');
export const keteranganBerkas = (jenis) => `${ATURAN[jenis].label}, maksimal 10 MB`;

const ekstensiDari = (nama) => nama.split('.').pop().toLowerCase();

/** Pesan kesalahan bila berkas tidak sesuai, atau null bila boleh. */
export const periksaBerkas = (file, jenis) => {
  if (!ATURAN[jenis].ekstensi.includes(ekstensiDari(file.name))) return `File harus berformat ${ATURAN[jenis].label}.`;
  if (file.size > MAKS_BERKAS) return 'Ukuran file maksimal 10 MB.';
  if (file.size === 0) return 'File kosong. Pilih file lain.';
  return null;
};

const bukaDb = () =>
  new Promise((resolve, reject) => {
    const permintaan = indexedDB.open(NAMA_DB, 1);
    permintaan.onupgradeneeded = () => permintaan.result.createObjectStore(NAMA_STORE);
    permintaan.onsuccess = () => resolve(permintaan.result);
    permintaan.onerror = () => reject(permintaan.error);
  });

const operasi = async (mode, kerja) => {
  const db = await bukaDb();
  try {
    return await new Promise((resolve, reject) => {
      const transaksi = db.transaction(NAMA_STORE, mode);
      const permintaan = kerja(transaksi.objectStore(NAMA_STORE));
      transaksi.oncomplete = () => resolve(permintaan.result);
      transaksi.onerror = () => reject(transaksi.error);
      transaksi.onabort = () => reject(transaksi.error);
    });
  } finally {
    db.close();
  }
};

/** Menyimpan berkas dan mengembalikan keterangannya. */
export const simpanBerkas = async (file, jenis) => {
  const masalah = periksaBerkas(file, jenis);
  if (masalah) throw new Error(masalah);
  // Tipe ditentukan dari ekstensi yang diizinkan, bukan dari tipe yang dikirim browser
  const tipe = TIPE[ekstensiDari(file.name)];
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await operasi('readwrite', (store) => store.put(new Blob([file], { type: tipe }), id));
  return { id, nama: file.name, ukuran: file.size, tipe };
};

/** Isi berkas sebagai Blob, atau null bila tidak ada di perangkat ini. */
export const ambilBerkas = async (id) => (await operasi('readonly', (store) => store.get(id))) ?? null;

/** Alamat file statis di folder public, mengikuti base path aplikasi. */
export const alamatStatis = (url) => `${import.meta.env?.BASE_URL ?? '/'}${url.replace(/^\//, '')}`;

export const kosongkanBerkas = async () => {
  if (typeof indexedDB === 'undefined') return;
  try {
    await operasi('readwrite', (store) => store.clear());
  } catch (error) {
    console.warn('Berkas demo BMN gagal dikosongkan:', error);
  }
};
