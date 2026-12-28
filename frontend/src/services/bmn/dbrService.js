import { labelRuangan, PERAN, RUANGAN } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { getData, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, idBerikut, jalankan } from './bmnResponse.js';
import { cariAtauGagal, wajibPeran } from './bmnHelper.js';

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
      .sort((a, b) => b.periode.localeCompare(a.periode))
      .map(ringkasSnapshot);
    return {
      ruangan,
      ...susun(barangs, publik),
      snapshots,
      pdf_terbaru: snapshots.find((s) => s.pdf) ?? null,
    };
  });

export const getSnapshot = (id, { publik = false } = {}) =>
  jalankan(() => {
    const snapshot = cariAtauGagal(getData().dbr_snapshots, id, 'Snapshot DBR');
    return { ...snapshot, ruangan: cariRuangan(snapshot.ruangan_id), ...susun(snapshot.barangs, publik) };
  });

/** Mengunci daftar barang ruangan saat ini untuk satu periode (`YYYY-MM`). */
export const buatSnapshot = (ruanganId, periode) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    const ruangan = cariRuangan(ruanganId);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periode ?? '')) throw new BmnError('Periode wajib dipilih.', { periode: ['Periode wajib dipilih.'] });
    if (periode > toIsoDate().slice(0, 7)) throw new BmnError('Periode belum berjalan.', { periode: ['Pilih bulan ini atau sebelumnya.'] });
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
