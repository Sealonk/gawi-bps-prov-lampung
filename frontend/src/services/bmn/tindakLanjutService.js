import { JENIS, JENIS_BERBAST, KONDISI_BARANG, KONDISI_KEMBALI, POSISI, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { getData, getProfil } from './bmnDemoStore.js';
import { BmnError, cocokTeks, jalankan, paginate } from './bmnResponse.js';
import { lengkapiPengajuan, tambahRiwayat, ubahKondisi } from './bmnHelper.js';
import { aksiTiket, DI_ADMIN_BMN, pindahPosisi, wajibIsi } from './tiketHelper.js';

export const getTindakLanjuts = ({ search, posisi, jenis, hanyaLewat, ...params } = {}) =>
  jalankan(() => {
    const data = getData();
    const dasar = data.pengajuans
      .filter((p) => p.posisi !== POSISI.DRAFT)
      .map((p) => lengkapiPengajuan(data, p))
      .filter(
        (p) =>
          (!jenis || p.jenis_pengajuan === jenis) && (!hanyaLewat || p.sla.lewat) &&
          cocokTeks(search, p.nomor_pengajuan, p.nama_barang, p.pemohon_nama, p.rekanan?.nama)
      );
    const jumlah = { semua: dasar.length };
    dasar.forEach((p) => { jumlah[p.posisi] = (jumlah[p.posisi] ?? 0) + 1; });
    const hasil = dasar
      .filter((p) => !posisi || posisi === 'semua' || p.posisi === posisi)
      .sort((a, b) => Number(b.sla.lewat) - Number(a.sla.lewat) || b.id - a.id);
    return { ...paginate(hasil, params), jumlah };
  });

const penanganan = {
  [JENIS.PEMINJAMAN]: ({ tiket, barangs, catatan }) => {
    barangs.forEach((barang) => {
      barang.status_penggunaan = `Sedang Dipinjam (${tiket.pemohon_nama})`;
      barang.nama_pengguna = tiket.pemohon_nama;
      barang.pegawai_nip_baru = tiket.pemohon_nip_baru;
      tambahRiwayat(barang, { jenis_aktivitas: 'peminjaman', pemegang_sesudah_nama: tiket.pemohon_nama, catatan: `Dipinjam (${tiket.nomor_pengajuan}).` });
    });
    tiket.status = 'disetujui';
    pindahPosisi(tiket, POSISI.DIPINJAM, catatan || 'Disetujui dan barang diserahkan.');
  },
  [JENIS.PENGEMBALIAN]: ({ data, tiket, barangs, catatan }) => {
    barangs.forEach((barang) => {
      const kondisi = tiket.kondisi_kembali?.[barang.id] ?? barang.kondisi;
      if (!KONDISI_KEMBALI.includes(kondisi)) throw new BmnError('Kondisi pengembalian tidak valid.');
      ubahKondisi(barang, kondisi, { jenis_aktivitas: 'pengembalian', pemegang_sebelum_nama: barang.nama_pengguna, catatan: `Dikembalikan (${tiket.nomor_pengajuan}).` });
      Object.assign(barang, { status_penggunaan: STATUS_PENGGUNAAN.TERSEDIA, nama_pengguna: null, pegawai_nip_baru: null });

      const pinjaman = data.pengajuans.find((p) => p.posisi === POSISI.DIPINJAM && p.daftar_barang_ids.includes(barang.id));
      if (!pinjaman) return;
      pinjaman.dikembalikan_ids = [...(pinjaman.dikembalikan_ids ?? []), barang.id];
      if (pinjaman.dikembalikan_ids.length === pinjaman.daftar_barang_ids.length) {
        pindahPosisi(pinjaman, POSISI.SELESAI, 'Semua barang sudah dikembalikan.');
      }
    });
    pindahPosisi(tiket, POSISI.SELESAI, catatan || 'Barang diterima kembali.');
  },
  [JENIS.PENYERAHAN]: ({ tiket, barangs, catatan }) => {
    barangs.forEach((barang) => {
      tambahRiwayat(barang, {
        jenis_aktivitas: 'mutasi_pemegang',
        pemegang_sebelum_nama: barang.nama_pengguna,
        pemegang_sesudah_nama: tiket.target_pemegang_nama,
        lokasi_ruangan: tiket.target_lokasi || barang.lokasi_ruangan,
        catatan: `Penyerahan permanen (${tiket.nomor_pengajuan}).`,
      });
      barang.nama_pengguna = tiket.target_pemegang_nama;
      barang.pegawai_nip_baru = tiket.target_pemegang_nip;
      barang.lokasi_ruangan = tiket.target_lokasi || barang.lokasi_ruangan;
      barang.status_penggunaan = STATUS_PENGGUNAAN.DIGUNAKAN;
    });
    pindahPosisi(tiket, POSISI.SELESAI, catatan || 'Disetujui dan diserahkan.');
  },
  [JENIS.PENGADAAN]: ({ tiket, catatan }) => {
    pindahPosisi(tiket, POSISI.SELESAI, catatan || 'Usulan diterima untuk rencana pengadaan.');
  },
};

/** Menyetujui pengajuan selain perbaikan. Alur perbaikan ada di `perbaikanService.js`. */
export const setujuiPengajuan = (id, catatan) =>
  aksiTiket(id, { ...DI_ADMIN_BMN, message: 'Pengajuan berhasil diproses.' }, ({ data, tiket, barangs }) => {
    if (!penanganan[tiket.jenis_pengajuan]) throw new BmnError('Perbaikan diproses lewat langkah perbaikan.');
    tiket.disetujui_oleh = getProfil().nama;
    tiket.disetujui_pada = new Date().toISOString();
    if (JENIS_BERBAST.includes(tiket.jenis_pengajuan)) {
      tiket.bast_nomor = `BAST-CONTOH/${String(tiket.id).padStart(3, '0')}`;
      tiket.bast_tanggal = toIsoDate();
    }
    penanganan[tiket.jenis_pengajuan]({ data, tiket, barangs, catatan: catatan?.trim() });
  });

// TODO(konfirmasi tim BMN #3): apakah status Ditolak diperlukan di semua alur.
export const tolakPengajuan = (id, alasan) =>
  aksiTiket(id, { ...DI_ADMIN_BMN, message: 'Pengajuan ditolak.' }, ({ tiket, barangs }) => {
    const teks = wajibIsi(alasan, 'Alasan penolakan wajib diisi.');
    tiket.status = 'ditolak';
    tiket.catatan_admin = teks;
    // Kondisi yang berubah otomatis saat perbaikan diajukan dikembalikan ke semula
    if (tiket.jenis_pengajuan === JENIS.PEMELIHARAAN && tiket.kondisi_awal === KONDISI_BARANG.BAIK && barangs[0].kondisi === KONDISI_BARANG.KENDALA) {
      ubahKondisi(barangs[0], KONDISI_BARANG.BAIK, { catatan: `Pengajuan perbaikan ditolak (${tiket.nomor_pengajuan}).` });
    }
    pindahPosisi(tiket, POSISI.SELESAI, `Ditolak: ${teks}`);
  });
