import { JENIS, KONDISI_BARANG, PENYELESAIAN, POSISI } from '../../../constants/bmnDemo.js';
import { toIsoDate } from '../../../lib/dateUtils.js';

const { BAIK, KENDALA, TIDAK_BISA, RUSAK_BERAT } = KONDISI_BARANG;

const lampiran = (...isi) => isi.filter(([, berkas]) => berkas).map(([label, berkas]) => ({ label, berkas }));

/** Kejadian perbaikan pada histori barang, satu untuk setiap langkah tiket. */
const kejadianPerbaikan = (tiket, langkah, index, kondisi) => {
  const nomor = tiket.nomor_pengajuan;
  const dasar = { jenis_aktivitas: 'pemeliharaan', catatan: `${langkah.catatan} (${nomor})` };
  if (index === 0) {
    return {
      ...dasar,
      catatan: `Perbaikan diajukan ${tiket.pemohon_nama}: ${tiket.keperluan} (${nomor})`,
      ke: kondisi === BAIK ? KENDALA : kondisi,
      lampiran: lampiran(['Foto barang / kerusakan', tiket.foto_barang], ['Foto stiker NUP', tiket.foto_nup]),
    };
  }
  if (langkah.posisi === POSISI.ADMIN_BMN) {
    return {
      jenis_aktivitas: 'rekomendasi_ti',
      catatan: `Rekomendasi Tim TI oleh ${langkah.oleh}: ${tiket.rekomendasi_tim_ti} Diteruskan ke Admin BMN (${nomor}).`,
    };
  }
  if (langkah.posisi === POSISI.DITUNDA) return { ...dasar, ke: TIDAK_BISA };
  if (langkah.posisi === POSISI.SERAH_KEMBALI) return { ...dasar, lampiran: lampiran(['Nota perbaikan', tiket.nota_perbaikan]) };
  if (langkah.posisi === POSISI.SELESAI) {
    if (tiket.hasil === 'selesai') return { ...dasar, jenis_aktivitas: 'serah_kembali', ke: BAIK };
    const langsung = PENYELESAIAN.find((p) => p.value === tiket.hasil);
    return { ...dasar, ke: langsung ? langsung.kondisi : RUSAK_BERAT, lampiran: lampiran(['Nota perbaikan', tiket.nota_perbaikan]) };
  }
  return dasar;
};

const kejadianLain = (tiket, langkah) => {
  if (tiket.jenis_pengajuan === JENIS.PEMINJAMAN && langkah.posisi === POSISI.DIPINJAM) {
    return { jenis_aktivitas: 'peminjaman', pemegang_sesudah_nama: tiket.pemohon_nama, catatan: `Dipinjam (${tiket.nomor_pengajuan}).` };
  }
  if (tiket.jenis_pengajuan === JENIS.PENYERAHAN && langkah.posisi === POSISI.SELESAI) {
    return { jenis_aktivitas: 'mutasi_pemegang', pemegang_sesudah_nama: tiket.target_pemegang_nama, catatan: `Penyerahan permanen (${tiket.nomor_pengajuan}).` };
  }
  return null;
};

/** Menyalin perjalanan tiket ke histori barang, sehingga isi keduanya selalu cocok. */
const catatTiket = (barang, tiket) => {
  let kondisi = tiket.kondisi_awal;
  tiket.riwayat_posisi.forEach((langkah, index) => {
    const kejadian = tiket.jenis_pengajuan === JENIS.PEMELIHARAAN
      ? kejadianPerbaikan(tiket, langkah, index, kondisi)
      : kejadianLain(tiket, langkah);
    if (!kejadian) return;
    const { ke, ...isi } = kejadian;
    barang.riwayats.push({
      tanggal_pencatatan: toIsoDate(new Date(langkah.pada)),
      pada: langkah.pada,
      dicatat_oleh: langkah.oleh,
      metode_pencatatan: 'sistem',
      lokasi_ruangan: tiket.lokasi_awal ?? barang.lokasi_ruangan,
      ...(ke && { kondisi_sebelum: kondisi, kondisi_sesudah: ke }),
      ...isi,
    });
    if (ke) kondisi = ke;
  });
  if (tiket.hasil !== 'tidak_bisa_diperbaiki') return;
  const akhir = tiket.riwayat_posisi.at(-1);
  barang.riwayats.push({
    jenis_aktivitas: 'mutasi_pemegang',
    tanggal_pencatatan: toIsoDate(new Date(akhir.pada)),
    pada: akhir.pada,
    dicatat_oleh: akhir.oleh,
    metode_pencatatan: 'sistem',
    pemegang_sebelum_nama: tiket.pemohon_nama,
    pemegang_sesudah_nama: barang.nama_pengguna,
    lokasi_ruangan: barang.lokasi_ruangan,
    catatan: `Ditarik ke Gudang BMN karena rusak berat (${tiket.nomor_pengajuan}).`,
  });
};

/** Melengkapi histori semua barang dari tiket contoh, lalu mengurutkannya menurut waktu. */
export const lengkapiRiwayat = (barangs, pengajuans) => {
  pengajuans
    .filter((tiket) => tiket.posisi !== POSISI.DRAFT)
    .forEach((tiket) => tiket.daftar_barang_ids.forEach((id) => catatTiket(barangs.find((b) => b.id === id), tiket)));
  barangs.forEach((barang) => {
    barang.riwayats = barang.riwayats
      .map((r, urutan) => ({ r, urutan }))
      .sort((a, b) => a.r.tanggal_pencatatan.localeCompare(b.r.tanggal_pencatatan) || a.urutan - b.urutan)
      .map(({ r }, index) => ({ ...r, id: index + 1 }));
  });
};
