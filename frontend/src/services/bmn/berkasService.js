/**
 * Penyimpanan isi foto dan dokumen di browser (IndexedDB), karena localStorage hanya sekitar 5 MB.
 * Data BMN hanya menyimpan keterangan berkas: `{ id, nama, ukuran, tipe }`.
 * Berkas contoh dari seed memakai `url` (file statis) atau `contoh: true` (tanpa isi).
 */
const NAMA_DB = 'gawi-bmn-demo';
const NAMA_STORE = 'berkas';
const MB = 1024 * 1024;
/** Batas menurut CODING_STANDARDS Bagian 9.3: gambar 2 MB, PDF 5 MB. */
const MAKS_GAMBAR = 2 * MB;
const MAKS_PDF = 5 * MB;
/** Foto HP sering lebih dari 2 MB. Sampai batas ini fotonya diperkecil otomatis. */
const MAKS_GAMBAR_ASLI = 25 * MB;
const SISI_TERPANJANG = 1920;

const TIPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
const ATURAN = {
  foto: { ekstensi: ['jpg', 'jpeg', 'png'], label: 'JPG atau PNG', batas: 'maksimal 2 MB, foto lebih besar diperkecil otomatis' },
  pdf: { ekstensi: ['pdf'], label: 'PDF', batas: 'maksimal 5 MB' },
  dokumen: { ekstensi: ['pdf', 'jpg', 'jpeg', 'png'], label: 'PDF, JPG, atau PNG', batas: 'maksimal 5 MB untuk PDF dan 2 MB untuk gambar' },
};

export const terimaBerkas = (jenis) => ATURAN[jenis].ekstensi.map((e) => `.${e}`).join(',');
export const keteranganBerkas = (jenis) => `${ATURAN[jenis].label}, ${ATURAN[jenis].batas}`;

const ekstensiDari = (nama) => nama.split('.').pop().toLowerCase();

/** Pesan kesalahan bila berkas tidak sesuai, atau null bila boleh. */
export const periksaBerkas = (file, jenis) => {
  if (!ATURAN[jenis].ekstensi.includes(ekstensiDari(file.name))) return `File harus berformat ${ATURAN[jenis].label}.`;
  if (ekstensiDari(file.name) === 'pdf') {
    if (file.size > MAKS_PDF) return 'Ukuran PDF maksimal 5 MB.';
  } else if (file.size > MAKS_GAMBAR_ASLI) return 'Foto terlalu besar untuk diperkecil. Pilih foto di bawah 25 MB.';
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

/** Memperkecil foto menjadi JPG di bawah 2 MB. Kualitas diturunkan bertahap bila masih terlalu besar. */
const perkecilFoto = async (file) => {
  const gambar = await createImageBitmap(file);
  const skala = Math.min(1, SISI_TERPANJANG / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  const konteks = kanvas.getContext('2d');
  // Bagian transparan PNG menjadi putih, bukan hitam
  konteks.fillStyle = '#fff';
  konteks.fillRect(0, 0, kanvas.width, kanvas.height);
  konteks.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  for (const kualitas of [0.85, 0.7, 0.5]) {
    const blob = await new Promise((resolve) => kanvas.toBlob(resolve, 'image/jpeg', kualitas));
    if (blob && blob.size <= MAKS_GAMBAR) return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
  }
  throw new Error('Foto gagal diperkecil. Pilih foto lain di bawah 2 MB.');
};

/** Menyimpan berkas dan mengembalikan keterangannya. */
export const simpanBerkas = async (asli, jenis) => {
  const masalah = periksaBerkas(asli, jenis);
  if (masalah) throw new Error(masalah);
  const gambarBesar = ekstensiDari(asli.name) !== 'pdf' && asli.size > MAKS_GAMBAR;
  const file = gambarBesar ? await perkecilFoto(asli) : asli;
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
