import { KONDISI_BARANG, PEGAWAI_DEMO, RUANGAN_DEMO, STATUS_PENGGUNAAN } from '../../../constants/bmnDemo.js';
import { addDaysIso, toIsoDate } from '../../../lib/dateUtils.js';
import { fotoBarang, gambar } from './seedFoto.js';

const { TERSEDIA, DIGUNAKAN, PEMELIHARAAN, DISIMPAN, DIHAPUSKAN } = STATUS_PENGGUNAAN;
const { BAIK, KENDALA, TIDAK_BISA, RUSAK_RINGAN, RUSAK_BERAT } = KONDISI_BARANG;
const [RAKA, SINTA, BIMA, LARAS, DIMAS, NADIA, YOGA] = PEGAWAI_DEMO;
const [R_PELAYANAN, R_GUDANG, R_UMUM, R_RAPAT, R_DISTRIBUSI, R_IPDS, R_PRODUKSI, R_AULA] = RUANGAN_DEMO;

const LAPTOP = ['tik', 'Laptop', '3100102002'];
const PC = ['tik', 'PC Unit', '3100102001'];
const PRINTER = ['tik', 'Printer', '3100203003'];
const PROYEKTOR = ['tik', 'Proyektor', '3050105048'];
const KAMERA = ['tik', 'Kamera', '3060102128'];
const AC = ['non_tik', 'AC', '3050204004'];
const MOBIL = ['non_tik', 'Mobil Dinas', '3020102003'];
const KURSI = ['non_tik', 'Kursi', '3050201003'];
const MEJA = ['non_tik', 'Meja', '3050201002'];

const MONITOR = ['tik', 'Monitor', '3100204001'];
const LEMARI = ['non_tik', 'Lemari', '3050104002'];

/** Spesifikasi dan nama lain contoh per tipe barang. */
const KETERANGAN = {
  Laptop: ['Layar 14 inci, RAM 16 GB, SSD 512 GB', 'Notebook, komputer jinjing'],
  'PC Unit': ['Intel Core i5, RAM 8 GB, SSD 256 GB', 'Komputer meja, desktop, CPU'],
  Printer: ['Tinta warna, cetak A4, pindai dan salin', 'Pencetak, mesin print'],
  Proyektor: ['3.600 lumen, HDMI', 'Infocus, LCD proyektor'],
  Kamera: ['Mirrorless full frame, lensa 24-105 mm', 'Kamera foto'],
  Monitor: ['24 inci, Full HD, HDMI', 'Layar komputer'],
  AC: ['Split 1,5 PK, R32', 'Pendingin ruangan'],
  Kursi: ['Kursi putar, sandaran jaring', 'Kursi kerja, kursi kantor'],
  Meja: ['120 x 60 cm, 2 laci', 'Meja kerja'],
  Lemari: ['Besi, 4 laci, kunci sentral', 'Lemari arsip, filing cabinet'],
  'Mobil Dinas': ['1.500 cc, 7 penumpang', 'Kendaraan operasional'],
};

const OS = { nama: 'Windows 11 Pro', jenis: 'lisensi', keterangan: 'Lisensi OEM, melekat di perangkat', berlaku_sampai: null };
const OFFICE = { nama: 'Office LTSC 2021', jenis: 'lisensi', keterangan: 'Lisensi satu perangkat', berlaku_sampai: null };
const langganan = (nama, sisaHari) => ({
  nama,
  jenis: 'subscription',
  keterangan: 'Akun langganan kantor',
  berlaku_sampai: addDaysIso(toIsoDate(), sisaHari),
});

// [jenis, nup, merk, tipe, kondisi, status, pemegang, ruangan, hariLalu, nilai, software]
const BARIS = [
  [LAPTOP, 11, 'Lenovo', 'ThinkPad T14', KENDALA, PEMELIHARAAN, RAKA, R_IPDS, 900, 18500000, [OS, OFFICE]],
  [LAPTOP, 12, 'Lenovo', 'ThinkPad T14', BAIK, DIGUNAKAN, SINTA, R_IPDS, 900, 18500000, [OS, OFFICE, langganan('Adobe Creative Cloud', 45)]],
  [LAPTOP, 13, 'Dell', 'Latitude 5430', BAIK, `Sedang Dipinjam (${RAKA.nama})`, RAKA, R_IPDS, 700, 17250000, [OS]],
  [LAPTOP, 14, 'Dell', 'Latitude 5430', BAIK, TERSEDIA, null, R_GUDANG, 700, 17250000, [OS, OFFICE]],
  [LAPTOP, 15, 'HP', 'ProBook 440 G9', BAIK, TERSEDIA, null, R_GUDANG, 500, 15800000, [OS]],
  [LAPTOP, 16, 'HP', 'ProBook 440 G9', RUSAK_BERAT, DISIMPAN, BIMA, R_GUDANG, 2600, 12000000, []],
  [PC, 21, 'Acer', 'Veriton S2690', BAIK, DIGUNAKAN, LARAS, R_PELAYANAN, 1100, 14200000, [OS, OFFICE]],
  [PC, 22, 'Acer', 'Veriton S2690', KENDALA, DIGUNAKAN, DIMAS, R_DISTRIBUSI, 1100, 14200000, [OS]],
  [PRINTER, 5, 'Epson', 'L6270', KENDALA, PEMELIHARAAN, NADIA, R_PRODUKSI, 800, 4650000, []],
  [PRINTER, 6, 'Canon', 'G3010', BAIK, DIGUNAKAN, LARAS, R_PELAYANAN, 650, 2900000, []],
  [PROYEKTOR, 3, 'Epson', 'EB-X500', BAIK, `Sedang Dipinjam (${YOGA.nama})`, YOGA, R_AULA, 1000, 7300000, []],
  [PROYEKTOR, 4, 'BenQ', 'MX560', BAIK, TERSEDIA, null, R_RAPAT, 400, 8100000, []],
  [KAMERA, 1, 'Sony', 'Alpha A7 IV', BAIK, TERSEDIA, null, R_IPDS, 600, 38500000, []],
  [KAMERA, 2, 'Canon', 'EOS R6', BAIK, DIGUNAKAN, SINTA, R_IPDS, 600, 36900000, []],
  [AC, 31, 'Daikin', 'FTKQ35', KENDALA, PEMELIHARAAN, BIMA, R_UMUM, 1500, 6800000, []],
  [AC, 32, 'Panasonic', 'CS-YN9', KENDALA, DIGUNAKAN, BIMA, R_RAPAT, 1200, 5400000, []],
  [MOBIL, 2, 'Toyota', 'Avanza', BAIK, DIGUNAKAN, BIMA, R_UMUM, 1900, 215000000, []],
  [KURSI, 101, 'Chitose', 'Yamato', BAIK, DIGUNAKAN, DIMAS, R_DISTRIBUSI, 1300, 950000, []],
  [KURSI, 102, 'Chitose', 'Yamato', RUSAK_BERAT, DISIMPAN, BIMA, R_GUDANG, 2900, 950000, []],
  [MEJA, 55, 'Olympic', 'MK-120', RUSAK_RINGAN, DIGUNAKAN, NADIA, R_PRODUKSI, 1300, 1750000, []],
  [MEJA, 40, 'Olympic', 'MK-100', RUSAK_BERAT, DIHAPUSKAN, null, R_GUDANG, 3600, 1200000, []],
  // id 22 dan seterusnya
  [PRINTER, 7, 'HP', 'LaserJet M211', TIDAK_BISA, PEMELIHARAAN, DIMAS, R_DISTRIBUSI, 950, 2350000, []],
  [MONITOR, 8, 'LG', '24MP400', KENDALA, PEMELIHARAAN, SINTA, R_IPDS, 870, 1850000, []],
  [LAPTOP, 9, 'Asus', 'ExpertBook B1', BAIK, DIGUNAKAN, YOGA, R_RAPAT, 1200, 13900000, [OS]],
  [KURSI, 103, 'Chitose', 'Yamato', RUSAK_BERAT, DIHAPUSKAN, null, R_GUDANG, 3600, 950000, []],
  [PC, 20, 'Lenovo', 'ThinkCentre M70', RUSAK_BERAT, DIGUNAKAN, DIMAS, R_DISTRIBUSI, 2800, 11500000, []],
  [LEMARI, 6, 'Lion', 'L-44', BAIK, DIGUNAKAN, SINTA, R_IPDS, 1400, 2650000, []],
  [KURSI, 104, 'Chitose', 'Yamato', BAIK, DIGUNAKAN, SINTA, R_IPDS, 1300, 950000, []],
  [KURSI, 105, 'Chitose', 'Yamato', BAIK, DIGUNAKAN, RAKA, R_IPDS, 1300, 950000, []],
  [MEJA, 56, 'Olympic', 'MK-120', BAIK, DIGUNAKAN, RAKA, R_IPDS, 1300, 1750000, []],
  // id 31 dan seterusnya: barang Rusak Berat untuk mencoba aksi massal di Penampungan
  [MONITOR, 9, 'LG', '24MP400', RUSAK_BERAT, DISIMPAN, BIMA, R_GUDANG, 870, 1850000, []],
  [PC, 19, 'Lenovo', 'ThinkCentre M70', RUSAK_BERAT, DIGUNAKAN, LARAS, R_PELAYANAN, 2800, 11500000, []],
  [AC, 30, 'Daikin', 'FTNE35', RUSAK_BERAT, DISIMPAN, BIMA, R_GUDANG, 3100, 5900000, []],
  [KURSI, 106, 'Chitose', 'Yamato', RUSAK_BERAT, DIGUNAKAN, NADIA, R_PRODUKSI, 2900, 950000, []],
  [MEJA, 41, 'Olympic', 'MK-100', RUSAK_BERAT, DISIMPAN, BIMA, R_GUDANG, 3300, 1200000, []],
  [PRINTER, 4, 'HP', 'DeskJet 2130', RUSAK_BERAT, DIGUNAKAN, DIMAS, R_DISTRIBUSI, 2500, 850000, []],
];

const ALFABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const tokenContoh = (id) =>
  `BMN-${Array.from({ length: 10 }, (_, i) => ALFABET[(id * 7 + i * (id + 11)) % ALFABET.length]).join('')}`;

/** Kursi NUP 102 dan Meja NUP 41 sudah diusulkan; Meja NUP 41 ada di draft SK. */
const DIUSULKAN = [19, 35];
/** Monitor NUP 9 baru menjadi Rusak Berat lewat tiket; sebelumnya Baik dan dipakai di Ruang IPDS. */
const RUSAK_LEWAT_TIKET = 31;

const keBarang = ([[kategori, jenisBmn, kode], nup, merk, tipe, kondisi, status, pemegang, ruangan, hariLalu, nilai, software], index) => {
  const id = index + 1;
  const tanggal = addDaysIso(toIsoDate(), -hariLalu);
  const dihapus = status === DIHAPUSKAN;
  const foto = fotoBarang(id);
  const nota = hariLalu < 700 ? { ...gambar('nota-pembelian'), nama: `nota-pembelian-${kode}-${nup}.svg` } : null;
  const usulan = DIUSULKAN.includes(id) ? new Date(`${addDaysIso(toIsoDate(), -12)}T09:20:00`).toISOString() : null;
  const lampiran = [foto && { label: 'Foto barang', berkas: foto }, nota && { label: 'Nota pembelian', berkas: nota }].filter(Boolean);
  // Nomor urut histori diberikan oleh `lengkapiRiwayat`
  const riwayats = [
    { jenis_aktivitas: 'registrasi_awal', tanggal_pencatatan: tanggal, kondisi_sesudah: BAIK, lokasi_ruangan: R_GUDANG, dicatat_oleh: BIMA.nama, metode_pencatatan: 'import', catatan: 'Barang didaftarkan dari berita acara penerimaan.', lampiran },
  ];
  const lewatTiket = id === RUSAK_LEWAT_TIKET;
  const ruanganLama = lewatTiket ? R_IPDS : ruangan;
  const pemegangLama = lewatTiket ? SINTA : [DIGUNAKAN, PEMELIHARAAN].includes(status) && pemegang;
  // Pemegang barang pinjaman dan barang di gudang dicatat oleh kejadiannya sendiri
  if (pemegangLama) {
    riwayats.push({ jenis_aktivitas: 'mutasi_pemegang', tanggal_pencatatan: addDaysIso(tanggal, 14), pemegang_sesudah_nama: pemegangLama.nama, lokasi_ruangan: ruanganLama, dicatat_oleh: BIMA.nama, metode_pencatatan: 'manual', catatan: `Diserahkan kepada ${pemegangLama.nama}.` });
  }
  if (hariLalu > 300) {
    const hasilCek = kondisi.startsWith('Rusak') && !lewatTiket ? kondisi : BAIK;
    riwayats.push({ jenis_aktivitas: 'kondisi_berkala', tanggal_pencatatan: addDaysIso(toIsoDate(), -120 - id), kondisi_sebelum: BAIK, kondisi_sesudah: hasilCek, lokasi_ruangan: ruanganLama, dicatat_oleh: BIMA.nama, metode_pencatatan: 'qr_scan', catatan: 'Pengecekan kondisi berkala.' });
  }
  if (usulan) {
    riwayats.push({ jenis_aktivitas: 'usulan_penghapusan', tanggal_pencatatan: toIsoDate(new Date(usulan)), pada: usulan, pemegang_sesudah_nama: BIMA.nama, lokasi_ruangan: R_GUDANG, dicatat_oleh: BIMA.nama, metode_pencatatan: 'sistem', catatan: 'Diusulkan untuk dihapuskan, barang ditarik ke Gudang BMN.' });
  }
  if (dihapus) {
    riwayats.push({ jenis_aktivitas: 'penghapusan', tanggal_pencatatan: addDaysIso(toIsoDate(), -30), dicatat_oleh: BIMA.nama, metode_pencatatan: 'manual', catatan: 'Dihapuskan dengan SK nomor SK-CONTOH/001.' });
  }
  return {
    id,
    kategori,
    jenis_bmn: jenisBmn,
    satuan_kerja_kode: '1800',
    kode_barang: kode,
    nup,
    qr_token: tokenContoh(id),
    qr_lama: `${kode}.${nup}`,
    nama_barang: `${jenisBmn} ${merk} ${tipe}`,
    merk,
    tipe,
    kondisi,
    tanggal_perolehan: tanggal,
    nilai_perolehan: nilai,
    status_penggunaan: status,
    nama_pengguna: pemegang?.nama ?? null,
    pegawai_nip_baru: pemegang?.nip ?? null,
    lokasi_ruangan: ruangan,
    catatan: null,
    spesifikasi: KETERANGAN[jenisBmn][0],
    nama_lain: KETERANGAN[jenisBmn][1],
    foto,
    nota_pembelian: nota,
    usulan_penghapusan: usulan ? { oleh: BIMA.nama, pada: usulan } : null,
    software,
    terkunci: dihapus,
    tanggal_penghapusan: dihapus ? addDaysIso(toIsoDate(), -30) : null,
    nomor_sk_penghapusan: dihapus ? 'SK-CONTOH/001' : null,
    riwayats,
  };
};

export const buatBarangAwal = () => BARIS.map(keBarang);
