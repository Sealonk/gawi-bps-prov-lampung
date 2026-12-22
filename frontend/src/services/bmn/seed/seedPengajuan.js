import { JENIS, PEGAWAI_DEMO, POSISI, RUANGAN_DEMO } from '../../../constants/bmnDemo.js';
import { mundurHariKerja } from '../../../pages/bmn/shared/utils/hariKerja.js';
import { toIsoDate } from '../../../lib/dateUtils.js';

const [RAKA, SINTA, BIMA, LARAS, DIMAS, NADIA, YOGA] = PEGAWAI_DEMO;

/** `langkah`: [posisi, hariKerjaLalu, oleh, catatan] */
const buatPengajuan = (id, { jenis, pemohon, barang = [], langkah, ...lain }) => {
  const riwayat = langkah.map(([posisi, lalu, oleh, catatan]) => ({
    posisi,
    pada: mundurHariKerja(lalu).toISOString(),
    oleh: oleh.nama,
    catatan,
  }));
  const awal = riwayat[0];
  const akhir = riwayat.at(-1);
  const draf = akhir.posisi === POSISI.DRAFT;
  const tanggal = toIsoDate(new Date(awal.pada));
  const [tahun, bulan] = tanggal.split('-');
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
    rekanan_id: null,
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
      jenis: JENIS.PEMELIHARAAN, pemohon: RAKA, barang: [1], status: 'disetujui', rekanan_id: 1,
      keperluan: 'Layar laptop berkedip dan sering mati sendiri.',
      rekomendasi_tim_ti: 'Panel layar perlu diganti. Data sudah dicadangkan, layak diperbaiki.',
      langkah: [
        [POSISI.ADMIN_TI, 9, RAKA, 'Pengajuan dikirim.'],
        [POSISI.ADMIN_BMN, 7, SINTA, 'Rekomendasi diisi dan diteruskan ke Admin BMN.'],
        [POSISI.REKANAN, 6, BIMA, 'Diteruskan ke rekanan servis.'],
      ],
    }),
    buatPengajuan(2, {
      jenis: JENIS.PEMELIHARAAN, pemohon: NADIA, barang: [9],
      keperluan: 'Hasil cetak bergaris dan kertas sering macet.',
      langkah: [[POSISI.ADMIN_TI, 2, NADIA, 'Pengajuan dikirim.']],
    }),
    buatPengajuan(3, {
      jenis: JENIS.PEMELIHARAAN, pemohon: BIMA, barang: [15],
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
  ],
  penghapusans: [
    {
      id: 1, bmn_barang_id: 21, metode: 'Pemusnahan', alasan: 'Rangka patah dan tidak layak pakai.', status: 'selesai',
      nomor_sk_penghapusan: 'SK-CONTOH/001', tanggal_penghapusan: toIsoDate(mundurHariKerja(22)),
      dibuat_oleh: BIMA.nama, created_at: mundurHariKerja(25).toISOString(),
    },
  ],
  notifikasis: [
    { id: 'bmn-demo-1', untuk: 'admin_bmn', title: 'Pengajuan melewati 5 hari kerja', message: 'Perbaikan AC Split Daikin masih di Admin BMN.', targetPath: '/bmn/tindak-lanjut/3', read: false },
    { id: 'bmn-demo-2', untuk: 'admin_ti', title: 'Perbaikan TIK baru', message: 'Printer Epson L6270 menunggu rekomendasi Tim TI.', targetPath: '/bmn/tindak-lanjut/2', read: false },
    { id: 'bmn-demo-3', untuk: 'pegawai', title: 'Laptop Anda sedang diservis', message: 'Laptop Lenovo ThinkPad T14 masih di rekanan.', targetPath: '/bmn/pengajuan?detail=1', read: false },
  ],
});
