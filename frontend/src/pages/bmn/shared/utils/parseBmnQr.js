import { RUANGAN } from '../../../../constants/bmnDemo.js';

/**
 * Membaca isi QR atau ketikan manual menjadi kunci pencarian barang.
 *
 * - QR baru : token `BMN-XXXXXXXXXX`, atau URL `/bmn/scan/{token}` dan `/bmn/qr/{token}`.
 * - QR lama : kode barang 10 digit diikuti NUP, misalnya `3100102002.15`.
 * - Manual  : salah satu bentuk di atas, atau NUP saja.
 *
 * Format QR lama masih asumsi; sesuaikan fungsi ini bila stiker asli berbeda.
 */
export const parseBmnQr = (input) => {
  const teks = String(input ?? '').trim();
  if (!teks) return null;

  const token = teks.toUpperCase().match(/\bBMN-[A-Z0-9]{10}\b/);
  if (token) return { jenis: 'qr_baru', qr_token: token[0] };

  const lama = teks.match(/(?:^|\D)(\d{10})\D+0*(\d+)\s*$/);
  if (lama) return { jenis: 'qr_lama', kode_barang: lama[1], nup: Number(lama[2]) };

  const nup = teks.match(/^(?:NUP\s*)?0*(\d{1,6})$/i);
  if (nup) return { jenis: 'nup', nup: Number(nup[1]) };

  return null;
};

/** ID ruangan dari QR pintu (`/bmn/dbr/{id}`), atau null bila bukan QR ruangan. */
export const parseQrRuangan = (input) => {
  const cocok = String(input ?? '').match(/\/bmn\/dbr\/([A-Za-z0-9-]+)\/?(?:[?#].*)?$/);
  return RUANGAN.find((r) => r.id === cocok?.[1]?.toUpperCase())?.id ?? null;
};

/** Mengembalikan semua barang yang cocok; NUP saja dapat cocok dengan beberapa barang. */
export const cocokkanBarang = (barangs, input) => {
  const kunci = parseBmnQr(input);
  if (!kunci) return [];
  return barangs.filter((b) => {
    if (kunci.jenis === 'qr_baru') return b.qr_token === kunci.qr_token;
    if (kunci.jenis === 'qr_lama') return b.kode_barang === kunci.kode_barang && b.nup === kunci.nup;
    return b.nup === kunci.nup;
  });
};
