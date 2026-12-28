import { JENIS, PEGAWAI_DEMO, POSISI, RUANGAN_DEMO } from '../../../constants/bmnDemo.js';
import { toIsoDate } from '../../../lib/dateUtils.js';
import { fotoPerbaikan, gambar } from './seedFoto.js';
import { REKANAN_AWAL } from './seedRekanan.js';
import { buatPerbaikanTambahan } from './seedPerbaikan.js';
import { waktuKerja } from './waktuSeed.js';

const [RAKA, SINTA, BIMA, LARAS, DIMAS, NADIA, YOGA] = PEGAWAI_DEMO;

/** Satu baris riwayat rekanan; `selesai` null berarti masih dikerjakan. */
const rekanan = (id, mulai, selesai = null, hasil = null, alasan = null) => ({
  rekanan_id: id,
  nama: REKANAN_AWAL.find((x) => x.id === id).nama,
  mulai: waktuKerja(mulai, id),
  selesai: selesai === null ? null : waktuKerja(selesai, id),
  hasil,
  alasan,
});

/** `langkah`: [posisi, hariKerjaLalu, oleh, catatan] */
const buatPengajuan = (id, { jenis, pemohon, barang = [], langkah, ...lain }) => {
  const riwayat = langkah.map(([posisi, lalu, oleh, catatan], i) => ({
    posisi,
    pada: waktuKerja(lalu, id + i),
    oleh: oleh.nama,
    catatan,
  }));
  const awal = riwayat[0];
  const akhir = riwayat.at(-1);
  const draf = akhir.posisi === POSISI.DRAFT;
  const tanggal = toIsoDate(new Date(awal.pada));
  const [tahun, bulan] = tanggal.split('-');
  const perbaikan = jenis === JENIS.PEMELIHARAAN;
  return {
    id,
    nomor_pengajuan: `BMN/${tahun}/${bulan}/${String(id).padStart(4, '0')}`,
    jenis_pengajuan: jenis,
    bmn_barang_id: barang[0] ?? null,
    daftar_barang_ids: barang,
    satuan_kerja_kode: '1800',
    jumlah: barang.length || 1,
    pemohon_nama: pemohon.nama,
    pemohon_nip_baru: pemohon.nip,
    tanggal_mulai: tanggal,
    tanggal_selesai: null,
    status: draf ? 'draf' : 'menunggu_persetujuan',
    posisi: akhir.posisi,
    diajukan_pada: draf ? null : awal.pada,
    selesai_pada: akhir.posisi === POSISI.SELESAI ? akhir.pada : null,
    rekomendasi_tim_ti: null,
    rekomendasi_ti_oleh: lain.rekomendasi_tim_ti ? SINTA.nama : null,
    rekomendasi_ti_nip: lain.rekomendasi_tim_ti ? SINTA.nip : null,
    rekomendasi_ti_pada: lain.rekomendasi_tim_ti ? riwayat.find((x) => x.posisi === POSISI.ADMIN_BMN)?.pada : null,
    foto_barang: null,
    foto_nup: null,
    kondisi_awal: perbaikan ? 'Baik' : null,
    rekanan_id: null,
    riwayat_rekanan: [],
    eksekutor: null,
    hasil: null,
    nota_perbaikan: null,
    barang_didaftarkan_ids: [],
    catatan_admin: null,
    file_lampiran: null,
    bast_nomor: null,
    riwayat_posisi: riwayat,
    created_at: awal.pada,
    ...lain,
  };
};

const bast = (id) => `BAST-CONTOH/${String(id).padStart(3, '0')}`;

export const buatPengajuanAwal = () => ({
  pengajuans: [
    buatPengajuan(1, {
      jenis: JENIS.PEMELIHARAAN, pemohon: RAKA, barang: [1], status: 'disetujui', rekanan_id: 5, eksekutor: BIMA.nama,
      ...fotoPerbaikan('laptop-berkedip', '3100102002-11'),
      riwayat_rekanan: [rekanan(1, 6, 3, 'Tidak sanggup', 'Panel layar tidak tersedia.'), rekanan(5, 3)],
      keperluan: 'Layar laptop berkedip dan sering mati sendiri.',
      rekomendasi_tim_ti: 'Panel layar perlu diganti. Data sudah dicadangkan, layak diperbaiki.',
      langkah: [
        [POSISI.ADMIN_TI, 9, RAKA, 'Pengajuan dikirim.'],
        [POSISI.ADMIN_BMN, 7, SINTA, 'Rekomendasi diisi dan diteruskan ke Admin BMN.'],
        [POSISI.REKANAN, 6, BIMA, 'Diteruskan ke CV Servis Komputer Contoh.'],
        [POSISI.REKANAN, 3, BIMA, 'Pindah ke PT Solusi Laptop Contoh. Alasan: Panel layar tidak tersedia.'],
      ],
    }),
    buatPengajuan(2, {
      jenis: JENIS.PEMELIHARAAN, pemohon: NADIA, barang: [9],
      ...fotoPerbaikan('printer-macet', '3100203003-5'),
      keperluan: 'Hasil cetak bergaris dan kertas sering macet.',
      langkah: [[POSISI.ADMIN_TI, 2, NADIA, 'Pengajuan dikirim.']],
    }),
    buatPengajuan(3, {
      jenis: JENIS.PEMELIHARAAN, pemohon: BIMA, barang: [15],
      ...fotoPerbaikan('ac-bocor', '3050204004-31'),
      keperluan: 'AC tidak dingin dan meneteskan air.',
      langkah: [[POSISI.ADMIN_BMN, 7, BIMA, 'Pengajuan dikirim.']],
    }),
    buatPengajuan(4, {
      jenis: JENIS.PEMINJAMAN, pemohon: RAKA, barang: [3], status: 'disetujui', bast_nomor: bast(4),
      keperluan: 'Pelatihan petugas lapangan.',
      langkah: [
        [POSISI.ADMIN_BMN, 12, RAKA, 'Pengajuan dikirim.'],
        [POSISI.DIPINJAM, 11, BIMA, 'Disetujui dan barang diserahkan.'],
      ],
    }),
    buatPengajuan(5, {
      jenis: JENIS.PEMINJAMAN, pemohon: YOGA, barang: [11], status: 'disetujui', bast_nomor: bast(5),
      keperluan: 'Sosialisasi kegiatan di aula.',
      langkah: [
        [POSISI.ADMIN_BMN, 4, YOGA, 'Pengajuan dikirim.'],
        [POSISI.DIPINJAM, 3, BIMA, 'Disetujui dan barang diserahkan.'],
      ],
    }),
    buatPengajuan(6, {
      jenis: JENIS.PENYERAHAN, pemohon: LARAS, barang: [10], status: 'selesai', bast_nomor: bast(6),
      keperluan: 'Printer dipakai tetap untuk pelayanan.',
      target_pemegang_nama: LARAS.nama, target_pemegang_nip: LARAS.nip, target_lokasi: RUANGAN_DEMO[0],
      langkah: [
        [POSISI.ADMIN_BMN, 20, LARAS, 'Pengajuan dikirim.'],
        [POSISI.SELESAI, 18, BIMA, 'Disetujui dan diserahkan.'],
      ],
    }),
    buatPengajuan(7, {
      jenis: JENIS.PENGADAAN, pemohon: DIMAS, jumlah: 2,
      nama_barang: 'Scanner dokumen', kategori: 'tik', merk_tipe: 'Pemindai otomatis, 40 lembar per menit',
      keperluan: 'Digitalisasi arsip dokumen lapangan.',
      langkah: [[POSISI.ADMIN_BMN, 1, DIMAS, 'Usulan dikirim.']],
    }),
    buatPengajuan(8, {
      jenis: JENIS.PEMINJAMAN, pemohon: RAKA, barang: [12],
      keperluan: 'Rapat koordinasi triwulan.',
      langkah: [[POSISI.DRAFT, 0, RAKA, 'Draft dibuat.']],
    }),
    buatPengajuan(9, {
      jenis: JENIS.PEMELIHARAAN, pemohon: DIMAS, barang: [8],
      ...fotoPerbaikan('pc-hang', '3100102001-22'),
      keperluan: 'Komputer sering hang saat membuka aplikasi.',
      rekomendasi_tim_ti: 'Ganti SSD dan tambah RAM, dapat dikerjakan rekanan.',
      langkah: [
        [POSISI.ADMIN_TI, 4, DIMAS, 'Pengajuan dikirim.'],
        [POSISI.ADMIN_BMN, 1, SINTA, 'Rekomendasi diisi dan diteruskan ke Admin BMN.'],
      ],
    }),
    buatPengajuan(10, {
      jenis: JENIS.PENGADAAN, pemohon: YOGA, jumlah: 1, status: 'ditolak',
      nama_barang: 'Drone pemetaan', kategori: 'tik', merk_tipe: 'Kamera 4K',
      keperluan: 'Dokumentasi kegiatan lapangan.', catatan_admin: 'Belum masuk rencana kebutuhan tahun ini.',
      langkah: [
        [POSISI.ADMIN_BMN, 15, YOGA, 'Usulan dikirim.'],
        [POSISI.SELESAI, 13, BIMA, 'Ditolak: belum masuk rencana kebutuhan tahun ini.'],
      ],
    }),
    buatPengajuan(11, {
      jenis: JENIS.PEMELIHARAAN, pemohon: DIMAS, barang: [22], status: 'disetujui', rekanan_id: 1, eksekutor: BIMA.nama,
      ...fotoPerbaikan('printer-tidak-menarik', '3100203003-7'),
      keperluan: 'Printer tidak menarik kertas.', catatan_admin: 'Suku cadang inden, menunggu dana bulan depan.',
      rekomendasi_tim_ti: 'Rol penarik kertas aus, perlu diganti rekanan.',
      riwayat_rekanan: [rekanan(1, 14, 10, 'Belum bisa diperbaiki', 'Suku cadang inden, menunggu dana bulan depan.')],
      langkah: [
        [POSISI.ADMIN_TI, 17, DIMAS, 'Pengajuan dikirim.'],
        [POSISI.ADMIN_BMN, 16, SINTA, 'Rekomendasi diisi Sinta Mahardika dan diteruskan ke Admin BMN.'],
        [POSISI.REKANAN, 14, BIMA, 'Diteruskan ke CV Servis Komputer Contoh.'],
        [POSISI.DITUNDA, 10, BIMA, 'Ditunda: Suku cadang inden, menunggu dana bulan depan.'],
      ],
    }),
    buatPengajuan(12, {
      jenis: JENIS.PEMELIHARAAN, pemohon: SINTA, barang: [23], status: 'disetujui', rekanan_id: 1, eksekutor: BIMA.nama, hasil: 'selesai',
      ...fotoPerbaikan('monitor-mati', '3100204001-8'),
      keperluan: 'Monitor mati setelah menyala beberapa menit.',
      rekomendasi_tim_ti: 'Kapasitor catu daya perlu diganti.',
      riwayat_rekanan: [rekanan(1, 3, 1, 'Selesai')],
      nota_perbaikan: gambar('nota-servis-monitor'),
      langkah: [
        [POSISI.ADMIN_TI, 5, SINTA, 'Pengajuan dikirim.'],
        [POSISI.ADMIN_BMN, 4, SINTA, 'Rekomendasi diisi Sinta Mahardika dan diteruskan ke Admin BMN.'],
        [POSISI.REKANAN, 3, BIMA, 'Diteruskan ke CV Servis Komputer Contoh.'],
        [POSISI.SERAH_KEMBALI, 1, BIMA, 'Perbaikan selesai, menunggu penyerahan kembali.'],
      ],
    }),
    buatPengajuan(13, {
      jenis: JENIS.PEMELIHARAAN, pemohon: YOGA, barang: [24], status: 'selesai', rekanan_id: 5, eksekutor: BIMA.nama, hasil: 'selesai',
      ...fotoPerbaikan('laptop-baterai', '3100102002-9'),
      keperluan: 'Baterai cepat habis.',
      rekomendasi_tim_ti: 'Baterai menurun, ganti baterai baru.',
      riwayat_rekanan: [rekanan(5, 32, 29, 'Selesai')],
      nota_perbaikan: gambar('nota-ganti-baterai'),
      langkah: [
        [POSISI.ADMIN_TI, 34, YOGA, 'Pengajuan dikirim.'],
        [POSISI.ADMIN_BMN, 33, SINTA, 'Rekomendasi diisi Sinta Mahardika dan diteruskan ke Admin BMN.'],
        [POSISI.REKANAN, 32, BIMA, 'Diteruskan ke PT Solusi Laptop Contoh.'],
        [POSISI.SERAH_KEMBALI, 29, BIMA, 'Perbaikan selesai, menunggu penyerahan kembali.'],
        [POSISI.SELESAI, 28, BIMA, 'Diserahkan kembali ke Yoga Pratama.'],
      ],
    }),
    buatPengajuan(14, {
      jenis: JENIS.PENGADAAN, pemohon: LARAS, jumlah: 3, status: 'selesai',
      nama_barang: 'Kursi tunggu pelayanan', kategori: 'non_tik', merk_tipe: 'Kursi 3 dudukan, rangka besi',
      keperluan: 'Kursi ruang tunggu pengunjung kurang.',
      langkah: [
        [POSISI.ADMIN_BMN, 9, LARAS, 'Usulan dikirim.'],
        [POSISI.SELESAI, 6, BIMA, 'Usulan diterima untuk rencana pengadaan.'],
      ],
    }),
    ...buatPerbaikanTambahan(buatPengajuan),
  ],
  perpindahans: [
    {
      id: 1, barang_id: 18, asal: RUANGAN_DEMO[4], tujuan: RUANGAN_DEMO[2], catatan: 'Penataan ulang ruang kerja.', metode: 'manual',
      pelapor_nama: RAKA.nama, pelapor_nip: RAKA.nip, dilaporkan_pada: waktuKerja(1, 4),
      status: 'menunggu', diputuskan_oleh: null, diputuskan_pada: null, alasan_tolak: null,
    },
  ],
  notifikasis: [
    { id: 'bmn-demo-0', untuk: 'admin_bmn', title: 'Perpindahan menunggu persetujuan', message: 'Raka Adiwinata: Kursi Chitose Yamato (NUP 101) ke Lantai 2 - Ruang Umum.', targetPath: '/bmn/monitoring?perpindahan=1', read: false },
    { id: 'bmn-demo-1', untuk: 'admin_bmn', title: 'Pengajuan melewati 5 hari kerja', message: 'Perbaikan AC Daikin masih di Admin BMN.', targetPath: '/bmn/tindak-lanjut/3', read: false },
    { id: 'bmn-demo-2', untuk: 'admin_ti', title: 'Perbaikan TIK baru', message: 'Printer Epson L6270 menunggu rekomendasi Tim TI.', targetPath: '/bmn/tindak-lanjut/2', read: false },
    { id: 'bmn-demo-3', untuk: 'pegawai', title: 'Laptop Anda sedang diservis', message: 'Laptop Lenovo ThinkPad T14 masih di rekanan.', targetPath: '/bmn/pengajuan?detail=1', read: false },
  ],
});
