import api from '../../lib/axios';
import { ambilBlob } from './bmnApi';

const KB = 1024;
const MB = 1024 * KB;
/** Batas layanan uploader (uploader/README.md). Nilainya sama dengan `config/bmn.php`. */
const MAKS_GAMBAR = 500 * KB;
const MAKS_PDF = MB;
/** Foto HP biasanya jauh di atas 500 KB. Sampai batas ini fotonya diperkecil otomatis. */
const MAKS_GAMBAR_ASLI = 25 * MB;
/** Percobaan pengecilan: sisi terpanjang dalam piksel dan kualitas JPG, dari yang paling jelas. */
const TINGKAT_PERKECIL = [[1920, 0.85], [1920, 0.7], [1600, 0.7], [1280, 0.65], [1024, 0.55]];

const ATURAN = {
  foto: { ekstensi: ['jpg', 'jpeg', 'png'], label: 'JPG atau PNG', batas: 'foto besar diperkecil otomatis' },
  pdf: { ekstensi: ['pdf'], label: 'PDF', batas: 'maksimal 1 MB' },
  dokumen: { ekstensi: ['pdf', 'jpg', 'jpeg', 'png'], label: 'PDF, JPG, atau PNG', batas: 'PDF maksimal 1 MB, foto besar diperkecil otomatis' },
};

export const terimaBerkas = (jenis) => ATURAN[jenis].ekstensi.map((e) => `.${e}`).join(',');
export const keteranganBerkas = (jenis) => `${ATURAN[jenis].label}, ${ATURAN[jenis].batas}`;

const ekstensiDari = (nama) => nama.split('.').pop().toLowerCase();

/** Pesan kesalahan bila berkas tidak sesuai, atau null bila boleh. */
export const periksaBerkas = (file, jenis) => {
  if (!ATURAN[jenis].ekstensi.includes(ekstensiDari(file.name))) return `File harus berformat ${ATURAN[jenis].label}.`;
  if (file.size === 0) return 'File kosong. Pilih file lain.';
  if (ekstensiDari(file.name) === 'pdf') {
    return file.size > MAKS_PDF ? 'Ukuran PDF maksimal 1 MB. Kompres file lalu unggah lagi.' : null;
  }
  return file.size > MAKS_GAMBAR_ASLI ? 'Foto terlalu besar untuk diperkecil. Pilih foto di bawah 25 MB.' : null;
};

const gambarKeJpg = (gambar, sisi, kualitas) => {
  const skala = Math.min(1, sisi / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  const konteks = kanvas.getContext('2d');
  // Bagian transparan PNG menjadi putih, bukan hitam
  konteks.fillStyle = '#fff';
  konteks.fillRect(0, 0, kanvas.width, kanvas.height);
  konteks.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  return new Promise((resolve) => { kanvas.toBlob(resolve, 'image/jpeg', kualitas); });
};

/** Memperkecil foto menjadi JPG paling besar 500 KB. */
const perkecilFoto = async (file) => {
  let gambar;
  try {
    gambar = await createImageBitmap(file);
  } catch {
    throw new Error('Foto tidak dapat dibaca. Pilih foto JPG atau PNG lain.');
  }
  try {
    for (const [sisi, kualitas] of TINGKAT_PERKECIL) {
      const blob = await gambarKeJpg(gambar, sisi, kualitas);
      if (blob && blob.size <= MAKS_GAMBAR) return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
    }
  } finally {
    gambar.close();
  }
  throw new Error('Foto gagal diperkecil. Pilih foto lain di bawah 500 KB.');
};

/**
 * Mengunggah berkas dan mengembalikan keterangannya: `{ id, nama, ukuran, tipe }`.
 * ID-nya dikirim bersama formulir; berkas baru dipakai setelah formulir itu disimpan.
 */
export const simpanBerkas = async (asli, jenis) => {
  const masalah = periksaBerkas(asli, jenis);
  if (masalah) throw new Error(masalah);
  const gambarBesar = ekstensiDari(asli.name) !== 'pdf' && asli.size > MAKS_GAMBAR;
  const formData = new FormData();
  formData.append('file', gambarBesar ? await perkecilFoto(asli) : asli);
  const response = await api.post('/bmn/berkas', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return response.data.data;
};

/** Isi berkas sebagai Blob. Akses diperiksa server, jadi alamatnya tidak dapat dibuka langsung. */
export const ambilBerkas = (id) => ambilBlob(`/bmn/berkas/${id}`);
