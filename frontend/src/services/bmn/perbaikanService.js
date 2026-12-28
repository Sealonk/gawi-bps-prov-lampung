import { GUDANG_BMN, JENIS, KONDISI_BARANG, PERAN, POSISI, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { getProfil } from './bmnDemoStore.js';
import { BmnError } from './bmnResponse.js';
import { cariAtauGagal, kirimNotifikasi, pindahKeGudang, tambahRiwayat, ubahKondisi } from './bmnHelper.js';
import { aksiTiket, pindahPosisi, statusPemakaian, wajibIsi } from './tiketHelper.js';

/** Kerangka aksi perbaikan oleh Admin BMN. Pelaksana terakhir dicatat untuk rekap SPIP. */
const aksiPerbaikan = (id, posisi, message, kerja) =>
  aksiTiket(id, { peran: PERAN.ADMIN_BMN, posisi, message }, ({ data, tiket, barangs: [barang] }) => {
    if (tiket.jenis_pengajuan !== JENIS.PEMELIHARAAN) throw new BmnError('Aksi ini hanya untuk perbaikan.');
    tiket.eksekutor = getProfil().nama;
    kerja({ data, tiket, barang });
  });

const mulaiRekanan = (data, tiket, barang, rekananId) => {
  const rekanan = cariAtauGagal(data.rekanans, rekananId, 'Rekanan');
  tiket.rekanan_id = rekanan.id;
  tiket.status = 'disetujui';
  tiket.riwayat_rekanan.push({
    rekanan_id: rekanan.id, nama: rekanan.nama, mulai: new Date().toISOString(), selesai: null, hasil: null, alasan: null,
  });
  barang.status_penggunaan = STATUS_PENGGUNAAN.PEMELIHARAAN;
  tambahRiwayat(barang, {
    jenis_aktivitas: 'pemeliharaan',
    kondisi_sesudah: barang.kondisi,
    catatan: `Diteruskan ke ${rekanan.nama} (${tiket.nomor_pengajuan}).`,
  });
  return rekanan;
};

const tutupRekanan = (tiket, hasil, alasan = null) => {
  const aktif = tiket.riwayat_rekanan.at(-1);
  if (aktif && !aktif.selesai) Object.assign(aktif, { selesai: new Date().toISOString(), hasil, alasan });
};

/** Nama pengisi dan waktu ikut disimpan sebagai jejak audit. */
export const isiRekomendasiTi = (id, rekomendasi) =>
  aksiTiket(
    id,
    { peran: PERAN.ADMIN_TI, posisi: [POSISI.ADMIN_TI], message: 'Rekomendasi tersimpan dan diteruskan ke Admin BMN.' },
    ({ data, tiket, barangs: [barang] }) => {
      const { nama, nip } = getProfil();
      tiket.rekomendasi_tim_ti = wajibIsi(rekomendasi, 'Rekomendasi Tim TI wajib diisi.');
      Object.assign(tiket, { rekomendasi_ti_oleh: nama, rekomendasi_ti_nip: nip, rekomendasi_ti_pada: new Date().toISOString() });
      pindahPosisi(tiket, POSISI.ADMIN_BMN, `Rekomendasi diisi ${nama} dan diteruskan ke Admin BMN.`);
      tambahRiwayat(barang, {
        jenis_aktivitas: 'rekomendasi_ti',
        catatan: `Rekomendasi Tim TI oleh ${nama}: ${tiket.rekomendasi_tim_ti} (${tiket.nomor_pengajuan})`,
      });
      kirimNotifikasi(data, PERAN.ADMIN_BMN, 'Rekomendasi Tim TI tersedia', `${barang.nama_barang} (${tiket.nomor_pengajuan}).`, `/bmn/tindak-lanjut/${tiket.id}`);
    }
  );

/** Meneruskan ke rekanan pertama, atau melanjutkan tiket yang ditunda. */
export const teruskanKeRekanan = (id, { rekanan_id: rekananId, catatan }) =>
  aksiPerbaikan(id, [POSISI.ADMIN_BMN, POSISI.DITUNDA], 'Pengajuan diteruskan ke rekanan.', ({ data, tiket, barang }) => {
    const rekanan = mulaiRekanan(data, tiket, barang, rekananId);
    pindahPosisi(tiket, POSISI.REKANAN, `Diteruskan ke ${rekanan.nama}.${catatan?.trim() ? ` ${catatan.trim()}` : ''}`);
  });

export const gantiRekanan = (id, { rekanan_id: rekananId, alasan }) =>
  aksiPerbaikan(id, [POSISI.REKANAN], 'Perbaikan dipindahkan ke rekanan lain.', ({ data, tiket, barang }) => {
    const teks = wajibIsi(alasan, 'Alasan pindah rekanan wajib diisi.');
    if (Number(rekananId) === tiket.rekanan_id) throw new BmnError('Pilih rekanan yang berbeda dari sebelumnya.');
    tutupRekanan(tiket, 'Tidak sanggup', teks);
    const rekanan = mulaiRekanan(data, tiket, barang, rekananId);
    pindahPosisi(tiket, POSISI.REKANAN, `Pindah ke ${rekanan.nama}. Alasan: ${teks}`);
  });

/** Menunda karena dana, teknisi, atau suku cadang. `tutup` mengakhiri tiket tanpa menunggu. */
export const tundaPerbaikan = (id, { alasan, tutup }) =>
  aksiPerbaikan(
    id,
    [POSISI.REKANAN, POSISI.DITUNDA],
    tutup ? 'Tiket ditutup. Barang ditandai tidak bisa digunakan.' : 'Perbaikan ditunda. Barang ditandai tidak bisa digunakan.',
    ({ tiket, barang }) => {
      const teks = wajibIsi(alasan, 'Alasan penundaan wajib diisi.');
      if (tiket.posisi === POSISI.DITUNDA && !tutup) throw new BmnError('Perbaikan ini sudah ditunda.');
      tutupRekanan(tiket, 'Belum bisa diperbaiki', teks);
      ubahKondisi(barang, KONDISI_BARANG.TIDAK_BISA, { jenis_aktivitas: 'pemeliharaan', catatan: `Belum bisa diperbaiki: ${teks} (${tiket.nomor_pengajuan})` });
      tiket.catatan_admin = teks;
      if (tutup) {
        tiket.hasil = 'ditutup_belum_bisa';
        barang.status_penggunaan = statusPemakaian(barang);
      }
      pindahPosisi(tiket, tutup ? POSISI.SELESAI : POSISI.DITUNDA, `${tutup ? 'Ditutup' : 'Ditunda'}: ${teks}`);
    }
  );

/** Barang kembali ke Admin BMN dulu, belum ke pemegang. Nota tanpa nominal biaya. */
export const selesaikanPerbaikan = (id, { nota, catatan } = {}) =>
  aksiPerbaikan(id, [POSISI.ADMIN_BMN, POSISI.REKANAN], 'Perbaikan selesai. Barang menunggu diserahkan kembali.', ({ tiket, barang }) => {
    tutupRekanan(tiket, 'Selesai');
    tiket.hasil = 'selesai';
    tiket.nota_perbaikan = nota ?? null;
    tiket.status = 'disetujui';
    barang.status_penggunaan = STATUS_PENGGUNAAN.PEMELIHARAAN;
    tambahRiwayat(barang, {
      jenis_aktivitas: 'pemeliharaan',
      catatan: `Perbaikan selesai, barang di Admin BMN (${tiket.nomor_pengajuan}).${nota ? ` Nota: ${nota.nama}.` : ''}`,
    });
    pindahPosisi(tiket, POSISI.SERAH_KEMBALI, catatan?.trim() || 'Perbaikan selesai, menunggu penyerahan kembali.');
  });

/** Menambahkan nota yang menyusul selama barang belum diserahkan kembali. */
export const simpanNota = (id, nota) =>
  aksiPerbaikan(id, [POSISI.SERAH_KEMBALI], 'Nota perbaikan tersimpan.', ({ tiket }) => {
    tiket.nota_perbaikan = nota;
  });

/** Menyerahkan kembali barang ke pemegangnya. Cukup tercatat di riwayat, tanpa BAST baru. */
export const serahkanKembali = (id, catatan) =>
  aksiPerbaikan(id, [POSISI.SERAH_KEMBALI], 'Barang sudah diserahkan kembali.', ({ tiket, barang }) => {
    const penerima = barang.nama_pengguna;
    if (!penerima) barang.lokasi_ruangan = GUDANG_BMN;
    barang.status_penggunaan = statusPemakaian(barang);
    const ringkas = penerima ? `Diserahkan kembali ke ${penerima}.` : 'Disimpan di Gudang BMN.';
    const lengkap = `${ringkas}${catatan?.trim() ? ` ${catatan.trim()}` : ''}`;
    ubahKondisi(barang, KONDISI_BARANG.BAIK, { jenis_aktivitas: 'serah_kembali', catatan: `${lengkap} (${tiket.nomor_pengajuan})` });
    pindahPosisi(tiket, POSISI.SELESAI, lengkap);
  });

/** Barang menjadi Rusak Berat, pindah ke Gudang BMN, dan muncul di Penampungan penghapusan. */
export const tandaiTidakBisaDiperbaiki = (id, alasan) =>
  aksiPerbaikan(
    id,
    [POSISI.ADMIN_BMN, POSISI.REKANAN, POSISI.DITUNDA],
    'Kondisi menjadi Rusak Berat. Barang masuk Penampungan penghapusan.',
    ({ tiket, barang }) => {
      const teks = wajibIsi(alasan, 'Alasan wajib diisi.');
      tutupRekanan(tiket, 'Tidak bisa diperbaiki', teks);
      ubahKondisi(barang, KONDISI_BARANG.RUSAK_BERAT, { jenis_aktivitas: 'pemeliharaan', catatan: `Tidak bisa diperbaiki: ${teks} (${tiket.nomor_pengajuan})` });
      pindahKeGudang(barang, `Ditarik ke Gudang BMN karena rusak berat (${tiket.nomor_pengajuan}).`);
      tiket.hasil = 'tidak_bisa_diperbaiki';
      tiket.catatan_admin = teks;
      pindahPosisi(tiket, POSISI.SELESAI, `Tidak bisa diperbaiki: ${teks}`);
    }
  );
