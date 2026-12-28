import { JENIS, KONDISI_BARANG, PEGAWAI_DEMO, POSISI, RUANGAN_DEMO } from '../../../constants/bmnDemo.js';
import { fotoPerbaikan } from './seedFoto.js';

const [, SINTA, BIMA, , DIMAS, NADIA, YOGA] = PEGAWAI_DEMO;

/** Perbaikan yang ditutup Admin BMN tanpa rekanan, dan perbaikan barang yang sudah Rusak. */
export const buatPerbaikanTambahan = (buatPengajuan) => [
  buatPengajuan(15, {
    jenis: JENIS.PEMELIHARAAN, pemohon: YOGA, barang: [16], status: 'selesai', eksekutor: BIMA.nama, hasil: 'ditutup_kendala',
    ...fotoPerbaikan('ac-berisik', '3050204004-32'),
    keperluan: 'AC ruang rapat berisik saat baru dinyalakan.',
    catatan_admin: 'Masih dingin dan bisa dipakai. Baling-baling diganti saat servis rutin berikutnya.',
    langkah: [
      [POSISI.ADMIN_BMN, 9, YOGA, 'Pengajuan dikirim.'],
      [POSISI.SELESAI, 6, BIMA, 'Ditutup, kendala masih ada: Masih dingin dan bisa dipakai. Baling-baling diganti saat servis rutin berikutnya.'],
    ],
  }),
  buatPengajuan(16, {
    jenis: JENIS.PEMELIHARAAN, pemohon: SINTA, barang: [31], status: 'selesai', rekanan_id: 1, eksekutor: BIMA.nama, hasil: 'tidak_bisa_diperbaiki',
    ...fotoPerbaikan('monitor-panel-pecah', '3100204001-9'),
    lokasi_awal: RUANGAN_DEMO[5],
    keperluan: 'Panel monitor pecah setelah jatuh dari meja.',
    rekomendasi_tim_ti: 'Panel pecah menyeluruh. Minta rekanan memeriksa harga panel pengganti.',
    catatan_admin: 'Panel pengganti sudah tidak diproduksi.',
    langkah: [
      [POSISI.ADMIN_TI, 24, SINTA, 'Pengajuan dikirim.'],
      [POSISI.ADMIN_BMN, 23, SINTA, 'Rekomendasi diisi Sinta Mahardika dan diteruskan ke Admin BMN.'],
      [POSISI.REKANAN, 22, BIMA, 'Diteruskan ke CV Servis Komputer Contoh.'],
      [POSISI.SELESAI, 18, BIMA, 'Tidak bisa diperbaiki: Panel pengganti sudah tidak diproduksi.'],
    ],
  }),
  buatPengajuan(17, {
    jenis: JENIS.PEMELIHARAAN, pemohon: DIMAS, barang: [36], kondisi_awal: KONDISI_BARANG.RUSAK_BERAT,
    ...fotoPerbaikan('printer-rusak', '3100203003-4'),
    keperluan: 'Bodi printer retak. Mohon diperiksa apakah masih bisa dipakai.',
    langkah: [[POSISI.ADMIN_TI, 1, DIMAS, 'Pengajuan dikirim.']],
  }),
  buatPengajuan(18, {
    jenis: JENIS.PEMELIHARAAN, pemohon: NADIA, barang: [20], kondisi_awal: KONDISI_BARANG.RUSAK_RINGAN,
    ...fotoPerbaikan('meja-laci-lepas', '3050201002-55'),
    keperluan: 'Laci meja lepas dari relnya.',
    langkah: [[POSISI.ADMIN_BMN, 2, NADIA, 'Pengajuan dikirim.']],
  }),
];
