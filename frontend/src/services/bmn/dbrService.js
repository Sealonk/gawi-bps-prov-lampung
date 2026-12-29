import { ambil, ambilPublik, kirim, ubah } from './bmnApi';

/** DBR real-time sebuah ruangan beserta daftar snapshot-nya. */
export const getDbr = (ruanganId) => ambil(`/ruangans/${ruanganId}/dbr`);

/** Isi snapshot beserta kondisi dan keberadaan terkini. */
export const getSnapshot = (id) => ambil(`/snapshots/${id}`);

/** Mengunci daftar barang ruangan saat ini untuk satu periode: triwulan (`YYYY-T1`) atau bulan (`YYYY-MM`). */
export const buatSnapshot = (ruanganId, periode) => kirim(`/ruangans/${ruanganId}/snapshots`, { periode });

/** Menyimpan, mengganti, atau menghapus (`null`) PDF bertanda tangan. Tautan pada QR pintu tidak berubah. */
export const simpanPdfSnapshot = (id, pdf) => ubah(`/snapshots/${id}/pdf`, { pdf_id: pdf?.id ?? null });

/**
 * Halaman QR pintu, tanpa login. Dicari lewat token acak dan tidak memuat nama pemegang.
 *
 * TODO(konfirmasi tim BMN #8): bolehkah daftar barang ruangan dilihat tanpa login.
 */
export const getDbrPublik = (token) => ambilPublik(`/dbr/${encodeURIComponent(token)}`);

export const getSnapshotPublik = (token, id) => ambilPublik(`/dbr/${encodeURIComponent(token)}/snapshots/${id}`);

export const alamatPdfPublik = (token, id) =>
  `${(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')}/publik/dbr/${encodeURIComponent(token)}/snapshots/${id}/pdf`;
