import { LABEL_AKTIVITAS } from '../../../../constants/bmnDemo.js';

export const adalahFoto = (berkas) => Boolean(berkas?.tipe?.startsWith('image/'));

const kunci = (berkas) => berkas.id ?? berkas.url ?? berkas.nama;

/**
 * Semua foto sebuah barang, terbaru lebih dulu: foto utama, foto bukti perbaikan, dan nota berupa gambar.
 *
 * @returns {Array<{kunci: string, berkas: Object, label: string, kejadian: string, tanggal: string|null}>}
 */
export const susunGaleri = (barang) => {
  const dariHistori = barang.riwayats.flatMap((r) =>
    (r.lampiran ?? [])
      .filter(({ berkas }) => adalahFoto(berkas))
      .map(({ label, berkas }) => ({
        kunci: `${r.id}-${kunci(berkas)}`,
        berkas,
        label,
        kejadian: LABEL_AKTIVITAS[r.jenis_aktivitas] ?? r.jenis_aktivitas,
        tanggal: r.tanggal_pencatatan,
        urutan: r.id,
      }))
  );
  const utama = barang.foto;
  const sudahAda = !utama || dariHistori.some((f) => kunci(f.berkas) === kunci(utama));
  const semua = sudahAda
    ? dariHistori
    : [...dariHistori, { kunci: 'utama', berkas: utama, label: 'Foto barang', kejadian: 'Data master', tanggal: null, urutan: 0 }];
  return semua.sort((a, b) => (b.tanggal ?? '').localeCompare(a.tanggal ?? '') || b.urutan - a.urutan);
};
