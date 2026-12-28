import { DBR_PUBLIK_INFO_TERKINI, labelRuangan, PERAN, POSISI, RUANGAN } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { awalPeriode, labelPeriode, periodeValid, urutanPeriode } from '../../pages/bmn/dbr/periode.js';
import { getData, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, idBerikut, jalankan } from './bmnResponse.js';
import { cariAtauGagal, tiketAktif, wajibPeran } from './bmnHelper.js';

/** Baris DBR. Snapshot menyimpan salinan baris ini, jadi tidak mengikuti perubahan barang. */
export const barisDbr = (b) => ({
  id: b.id,
  nama_barang: b.nama_barang,
  jenis_bmn: b.jenis_bmn,
  merk: b.merk,
  tipe: b.tipe,
  kode_barang: b.kode_barang,
  nup: b.nup,
  kondisi: b.kondisi,
  nama_pengguna: b.nama_pengguna,
});

const tanpaPemegang = (baris) => {
  const salinan = { ...baris };
  delete salinan.nama_pengguna;
  return salinan;
};

const rekapTipe = (barangs) => {
  const jumlah = new Map();
  barangs.forEach((b) => jumlah.set(b.jenis_bmn, (jumlah.get(b.jenis_bmn) ?? 0) + 1));
  return [...jumlah].map(([tipe, total]) => ({ tipe, total })).sort((a, b) => b.total - a.total || a.tipe.localeCompare(b.tipe, 'id'));
};

const susun = (barangs, publik) => {
  const urut = [...barangs].sort((a, b) => a.jenis_bmn.localeCompare(b.jenis_bmn, 'id') || a.nup - b.nup);
  // Nama pemegang dibuang di service agar tidak ikut terkirim ke halaman tanpa login
  return { barangs: publik ? urut.map(tanpaPemegang) : urut, rekap: rekapTipe(urut) };
};

const cariRuangan = (id) => cariAtauGagal(RUANGAN, id, 'Ruangan');

const ringkasSnapshot = ({ barangs, ...s }) => ({ ...s, total: barangs.length });

/**
 * DBR real-time sebuah ruangan beserta daftar snapshot-nya.
 *
 * TODO(konfirmasi tim BMN #8): bolehkah daftar barang ruangan dilihat tanpa login.
 */
export const getDbr = (ruanganId, { publik = false } = {}) =>
  jalankan(() => {
    const data = getData();
    const ruangan = cariRuangan(ruanganId);
    const barangs = data.barangs.filter((b) => !b.terkunci && b.lokasi_ruangan === labelRuangan(ruangan)).map(barisDbr);
    const snapshots = data.dbr_snapshots
      .filter((s) => s.ruangan_id === ruangan.id)
      .sort((a, b) => urutanPeriode(b.periode).localeCompare(urutanPeriode(a.periode)))
      .map(ringkasSnapshot);
    return {
      ruangan,
      ...susun(barangs, publik),
      snapshots,
      pdf_terbaru: snapshots.find((s) => s.pdf) ?? null,
    };
  });

const namaSingkat = (lokasi) => {
  const ruangan = RUANGAN.find((r) => labelRuangan(r) === lokasi);
  return ruangan ? `${ruangan.nama} Lt. ${ruangan.lantai}` : lokasi ?? 'lokasi belum diisi';
};

/** Keberadaan barang sekarang dibanding ruangan snapshot. Nama peminjam sengaja tidak disertakan. */
const keberadaan = (data, barang, ruangan) => {
  if (barang.terkunci) return { jenis: 'dihapuskan', teks: 'Sudah dihapuskan' };
  const posisi = tiketAktif(data, barang.id)?.posisi;
  if (posisi === POSISI.DIPINJAM) return { jenis: 'dipinjam', teks: 'Sedang dipinjam' };
  if (posisi === POSISI.REKANAN) return { jenis: 'rekanan', teks: 'Sedang di rekanan' };
  if (barang.lokasi_ruangan !== labelRuangan(ruangan)) return { jenis: 'berpindah', teks: `Berpindah ke ${namaSingkat(barang.lokasi_ruangan)}` };
  return { jenis: 'di_ruangan', teks: 'Di ruangan ini' };
};

/** Menempelkan keadaan sekarang pada baris snapshot. Isi snapshot sendiri tidak berubah. */
const denganTerkini = (data, baris, ruangan) => {
  const barang = data.barangs.find((b) => b.id === baris.id);
  if (!barang) return { ...baris, terkini: null };
  return {
    ...baris,
    terkini: { kondisi: barang.kondisi, kondisi_berubah: barang.kondisi !== baris.kondisi, keberadaan: keberadaan(data, barang, ruangan) },
  };
};

/**
 * Isi snapshot beserta kondisi dan keberadaan terkini.
 *
 * TODO(konfirmasi Pak Darma #11): halaman QR pintu memakai info terkini, atau murni data snapshot.
 */
export const getSnapshot = (id, { publik = false } = {}) =>
  jalankan(() => {
    const data = getData();
    const snapshot = cariAtauGagal(data.dbr_snapshots, id, 'Snapshot DBR');
    const ruangan = cariRuangan(snapshot.ruangan_id);
    const tampilTerkini = !publik || DBR_PUBLIK_INFO_TERKINI;
    const barangs = tampilTerkini ? snapshot.barangs.map((b) => denganTerkini(data, b, ruangan)) : snapshot.barangs;
    return { ...snapshot, ruangan, info_terkini: tampilTerkini, ...susun(barangs, publik) };
  });

/** Mengunci daftar barang ruangan saat ini untuk satu periode: triwulan (`YYYY-T1`) atau bulan (`YYYY-MM`). */
export const buatSnapshot = (ruanganId, periode) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    const ruangan = cariRuangan(ruanganId);
    if (!periodeValid(periode)) throw new BmnError('Periode wajib dipilih.', { periode: ['Periode wajib dipilih.'] });
    if (awalPeriode(periode) > toIsoDate().slice(0, 7)) {
      throw new BmnError('Periode belum berjalan.', { periode: [`${labelPeriode(periode)} belum dimulai.`] });
    }
    return ubahData((data) => {
      if (data.dbr_snapshots.some((s) => s.ruangan_id === ruangan.id && s.periode === periode)) {
        throw new BmnError('Snapshot untuk periode ini sudah ada.', { periode: ['Snapshot untuk periode ini sudah ada.'] });
      }
      const barangs = data.barangs.filter((b) => !b.terkunci && b.lokasi_ruangan === labelRuangan(ruangan)).map(barisDbr);
      if (barangs.length === 0) throw new BmnError('Ruangan ini belum memiliki barang.');
      const snapshot = {
        id: idBerikut(data.dbr_snapshots),
        ruangan_id: ruangan.id,
        periode,
        dibuat_oleh: getProfil().nama,
        dibuat_pada: new Date().toISOString(),
        barangs,
        pdf: null,
      };
      data.dbr_snapshots.push(snapshot);
      return snapshot;
    });
  }, 'Snapshot DBR tersimpan dan terkunci.');

/** Menyimpan (atau mengganti) PDF bertanda tangan. Tautan pada QR pintu tidak berubah. */
export const simpanPdfSnapshot = (id, pdf) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const snapshot = cariAtauGagal(data.dbr_snapshots, id, 'Snapshot DBR');
      snapshot.pdf = pdf ? { ...pdf, diunggah_pada: new Date().toISOString() } : null;
      return snapshot;
    });
  }, 'PDF bertanda tangan tersimpan.');
