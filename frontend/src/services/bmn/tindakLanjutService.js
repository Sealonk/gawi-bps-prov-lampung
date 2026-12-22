import { JENIS, JENIS_BERBAST, PERAN, POSISI, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { getData, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, jalankan, paginate } from './bmnResponse.js';
import { cariAtauGagal, kirimNotifikasi, lengkapiPengajuan, tambahRiwayat, wajibPeran } from './bmnHelper.js';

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

const pindahPosisi = (tiket, posisi, catatan) => {
  const sekarang = new Date().toISOString();
  tiket.posisi = posisi;
  tiket.riwayat_posisi.push({ posisi, pada: sekarang, oleh: getProfil().nama, catatan });
  if (posisi === POSISI.SELESAI) {
    tiket.selesai_pada = sekarang;
    if (tiket.status !== 'ditolak') tiket.status = 'selesai';
  }
};

/** Kerangka semua aksi: cek peran, cek posisi, ubah data, lalu beri tahu pemohon bila selesai. */
const aksi = (id, { peran, posisi, message }, kerja) =>
  jalankan(() => {
    wajibPeran(peran);
    return ubahData((data) => {
      const tiket = cariAtauGagal(data.pengajuans, id, 'Pengajuan');
      if (!posisi.includes(tiket.posisi)) throw new BmnError('Posisi pengajuan sudah berubah. Muat ulang halaman.');
      const barangs = tiket.daftar_barang_ids.map((b) => cariAtauGagal(data.barangs, b, 'Barang'));
      kerja({ data, tiket, barangs });
      const lengkap = lengkapiPengajuan(data, tiket);
      if (tiket.posisi === POSISI.SELESAI && tiket.pemohon_nip_baru !== getProfil().nip) {
        const hasil = tiket.status === 'ditolak' ? 'ditolak' : 'selesai';
        kirimNotifikasi(data, PERAN.PEGAWAI, `Pengajuan ${hasil}`, `${lengkap.nama_barang} (${tiket.nomor_pengajuan}).`, `/bmn/pengajuan?detail=${tiket.id}`);
        // Notifikasi pegawai hanya untuk pemohon yang disimulasikan
        data.notifikasis[0].nip = tiket.pemohon_nip_baru;
      }
      return lengkap;
    });
  }, message);

const DI_ADMIN_TI = { peran: PERAN.ADMIN_TI, posisi: [POSISI.ADMIN_TI] };
const DI_ADMIN_BMN = { peran: PERAN.ADMIN_BMN, posisi: [POSISI.ADMIN_BMN] };
const PERBAIKAN = { peran: PERAN.ADMIN_BMN, posisi: [POSISI.ADMIN_BMN, POSISI.REKANAN] };

const wajibPerbaikan = (tiket) => {
  if (tiket.jenis_pengajuan !== JENIS.PEMELIHARAAN) throw new BmnError('Aksi ini hanya untuk perbaikan.');
};

export const isiRekomendasiTi = (id, rekomendasi) =>
  aksi(id, { ...DI_ADMIN_TI, message: 'Rekomendasi tersimpan dan diteruskan ke Admin BMN.' }, ({ data, tiket, barangs }) => {
    if (!rekomendasi?.trim()) throw new BmnError('Rekomendasi Tim TI wajib diisi.');
    tiket.rekomendasi_tim_ti = rekomendasi.trim();
    pindahPosisi(tiket, POSISI.ADMIN_BMN, 'Rekomendasi diisi dan diteruskan ke Admin BMN.');
    kirimNotifikasi(data, PERAN.ADMIN_BMN, 'Rekomendasi Tim TI tersedia', `${barangs[0].nama_barang} (${tiket.nomor_pengajuan}).`, `/bmn/tindak-lanjut/${tiket.id}`);
  });

export const teruskanKeRekanan = (id, { rekanan_id: rekananId, catatan }) =>
  aksi(id, { ...DI_ADMIN_BMN, message: 'Pengajuan diteruskan ke rekanan.' }, ({ data, tiket, barangs: [barang] }) => {
    wajibPerbaikan(tiket);
    const rekanan = cariAtauGagal(data.rekanans, rekananId, 'Rekanan');
    tiket.rekanan_id = rekanan.id;
    tiket.status = 'disetujui';
    barang.status_penggunaan = STATUS_PENGGUNAAN.PEMELIHARAAN;
    pindahPosisi(tiket, POSISI.REKANAN, catatan?.trim() || `Diteruskan ke ${rekanan.nama}.`);
    tambahRiwayat(barang, { jenis_aktivitas: 'pemeliharaan', kondisi_sesudah: barang.kondisi, catatan: `Diperbaiki ${rekanan.nama} (${tiket.nomor_pengajuan}).` });
  });

const statusSetelahServis = (barang) =>
  barang.nama_pengguna ? STATUS_PENGGUNAAN.DIGUNAKAN : STATUS_PENGGUNAAN.TERSEDIA;

const penanganan = {
  [JENIS.PEMELIHARAAN]: ({ tiket, barangs: [barang], catatan }) => {
    tambahRiwayat(barang, { jenis_aktivitas: 'pemeliharaan', kondisi_sebelum: barang.kondisi, kondisi_sesudah: 'Baik', catatan: `Perbaikan selesai (${tiket.nomor_pengajuan}).` });
    barang.kondisi = 'Baik';
    barang.status_penggunaan = statusSetelahServis(barang);
    pindahPosisi(tiket, POSISI.SELESAI, catatan || 'Perbaikan selesai, barang kembali baik.');
  },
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
      tambahRiwayat(barang, { jenis_aktivitas: 'pengembalian', kondisi_sebelum: barang.kondisi, kondisi_sesudah: kondisi, pemegang_sebelum_nama: barang.nama_pengguna, catatan: `Dikembalikan (${tiket.nomor_pengajuan}).` });
      Object.assign(barang, { kondisi, status_penggunaan: STATUS_PENGGUNAAN.TERSEDIA, nama_pengguna: null, pegawai_nip_baru: null });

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

/** Menyetujui atau menyelesaikan pengajuan sesuai jenis layanannya. */
export const setujuiPengajuan = (id, catatan) =>
  aksi(id, { ...PERBAIKAN, message: 'Pengajuan berhasil diproses.' }, ({ data, tiket, barangs }) => {
    tiket.disetujui_oleh = getProfil().nama;
    tiket.disetujui_pada = new Date().toISOString();
    if (JENIS_BERBAST.includes(tiket.jenis_pengajuan)) {
      tiket.bast_nomor = `BAST-CONTOH/${String(tiket.id).padStart(3, '0')}`;
      tiket.bast_tanggal = toIsoDate();
    }
    penanganan[tiket.jenis_pengajuan]({ data, tiket, barangs, catatan: catatan?.trim() });
  });

/** Barang menjadi Rusak Berat. Penghapusan TIDAK otomatis; diproses di menu tersendiri. */
export const tandaiTidakBisaDiperbaiki = (id, alasan) =>
  aksi(id, { ...PERBAIKAN, message: 'Kondisi barang diubah menjadi Rusak Berat.' }, ({ tiket, barangs: [barang] }) => {
    wajibPerbaikan(tiket);
    if (!alasan?.trim()) throw new BmnError('Alasan wajib diisi.');
    tambahRiwayat(barang, { jenis_aktivitas: 'pemeliharaan', kondisi_sebelum: barang.kondisi, kondisi_sesudah: 'Rusak Berat', catatan: `Tidak bisa diperbaiki: ${alasan.trim()}` });
    barang.kondisi = 'Rusak Berat';
    barang.status_penggunaan = statusSetelahServis(barang);
    tiket.hasil = 'tidak_bisa_diperbaiki';
    tiket.catatan_admin = alasan.trim();
    pindahPosisi(tiket, POSISI.SELESAI, `Tidak bisa diperbaiki: ${alasan.trim()}`);
  });

// TODO(konfirmasi tim BMN #3): apakah status Ditolak diperlukan di semua alur.
export const tolakPengajuan = (id, alasan) =>
  aksi(id, { ...DI_ADMIN_BMN, message: 'Pengajuan ditolak.' }, ({ tiket }) => {
    if (!alasan?.trim()) throw new BmnError('Alasan penolakan wajib diisi.');
    tiket.status = 'ditolak';
    tiket.catatan_admin = alasan.trim();
    pindahPosisi(tiket, POSISI.SELESAI, `Ditolak: ${alasan.trim()}`);
  });
