import { PEGAWAI_DEMO, RUANGAN_DEMO, STATUS_PENGGUNAAN } from '../../../constants/bmnDemo.js';
import { addDaysIso, toIsoDate } from '../../../lib/dateUtils.js';

const { TERSEDIA, DIGUNAKAN, PEMELIHARAAN, DIHAPUSKAN } = STATUS_PENGGUNAAN;
const [RAKA, SINTA, BIMA, LARAS, DIMAS, NADIA, YOGA] = PEGAWAI_DEMO;
const [R_PELAYANAN, R_GUDANG, R_UMUM, R_RAPAT, R_DISTRIBUSI, R_IPDS, R_PRODUKSI, R_AULA] = RUANGAN_DEMO;

const LAPTOP = ['tik', 'Laptop', '3100102002'];
const PC = ['tik', 'PC Unit', '3100102001'];
const PRINTER = ['tik', 'Printer', '3100203003'];
const PROYEKTOR = ['tik', 'Proyektor', '3050105048'];
const KAMERA = ['tik', 'Kamera', '3060102128'];
const AC = ['non_tik', 'AC Split', '3050204004'];
const MOBIL = ['non_tik', 'Mobil Dinas', '3020102003'];
const KURSI = ['non_tik', 'Kursi Kerja', '3050201003'];
const MEJA = ['non_tik', 'Meja Kerja', '3050201002'];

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
  [LAPTOP, 11, 'Lenovo', 'ThinkPad T14', 'Rusak Ringan', PEMELIHARAAN, RAKA, R_IPDS, 900, 18500000, [OS, OFFICE]],
  [LAPTOP, 12, 'Lenovo', 'ThinkPad T14', 'Baik', DIGUNAKAN, SINTA, R_IPDS, 900, 18500000, [OS, OFFICE, langganan('Adobe Creative Cloud', 45)]],
  [LAPTOP, 13, 'Dell', 'Latitude 5430', 'Baik', `Sedang Dipinjam (${RAKA.nama})`, RAKA, R_IPDS, 700, 17250000, [OS]],
  [LAPTOP, 14, 'Dell', 'Latitude 5430', 'Baik', TERSEDIA, null, R_GUDANG, 700, 17250000, [OS, OFFICE]],
  [LAPTOP, 15, 'HP', 'ProBook 440 G9', 'Baik', TERSEDIA, null, R_GUDANG, 500, 15800000, [OS]],
  [LAPTOP, 16, 'HP', 'ProBook 440 G9', 'Rusak Berat', TERSEDIA, null, R_GUDANG, 2600, 12000000, []],
  [PC, 21, 'Acer', 'Veriton S2690', 'Baik', DIGUNAKAN, LARAS, R_PELAYANAN, 1100, 14200000, [OS, OFFICE]],
  [PC, 22, 'Acer', 'Veriton S2690', 'Rusak Ringan', DIGUNAKAN, DIMAS, R_DISTRIBUSI, 1100, 14200000, [OS]],
  [PRINTER, 5, 'Epson', 'L6270', 'Rusak Ringan', PEMELIHARAAN, NADIA, R_PRODUKSI, 800, 4650000, []],
  [PRINTER, 6, 'Canon', 'G3010', 'Baik', DIGUNAKAN, LARAS, R_PELAYANAN, 650, 2900000, []],
  [PROYEKTOR, 3, 'Epson', 'EB-X500', 'Baik', `Sedang Dipinjam (${YOGA.nama})`, YOGA, R_AULA, 1000, 7300000, []],
  [PROYEKTOR, 4, 'BenQ', 'MX560', 'Baik', TERSEDIA, null, R_RAPAT, 400, 8100000, []],
  [KAMERA, 1, 'Sony', 'Alpha A7 IV', 'Baik', TERSEDIA, null, R_IPDS, 600, 38500000, []],
  [KAMERA, 2, 'Canon', 'EOS R6', 'Baik', DIGUNAKAN, SINTA, R_IPDS, 600, 36900000, []],
  [AC, 31, 'Daikin', 'FTKQ35', 'Rusak Ringan', PEMELIHARAAN, BIMA, R_UMUM, 1500, 6800000, []],
  [AC, 32, 'Panasonic', 'CS-YN9', 'Baik', DIGUNAKAN, BIMA, R_RAPAT, 1200, 5400000, []],
  [MOBIL, 2, 'Toyota', 'Avanza', 'Baik', DIGUNAKAN, BIMA, R_UMUM, 1900, 215000000, []],
  [KURSI, 101, 'Chitose', 'Yamato', 'Baik', DIGUNAKAN, DIMAS, R_DISTRIBUSI, 1300, 950000, []],
  [KURSI, 102, 'Chitose', 'Yamato', 'Rusak Berat', TERSEDIA, null, R_GUDANG, 2900, 950000, []],
  [MEJA, 55, 'Olympic', 'MK-120', 'Baik', DIGUNAKAN, NADIA, R_PRODUKSI, 1300, 1750000, []],
  [MEJA, 40, 'Olympic', 'MK-100', 'Rusak Berat', DIHAPUSKAN, null, R_GUDANG, 3600, 1200000, []],
];

const ALFABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const tokenContoh = (id) =>
  `BMN-${Array.from({ length: 10 }, (_, i) => ALFABET[(id * 7 + i * (id + 11)) % ALFABET.length]).join('')}`;

const keBarang = ([[kategori, jenisBmn, kode], nup, merk, tipe, kondisi, status, pemegang, ruangan, hariLalu, nilai, software], index) => {
  const id = index + 1;
  const tanggal = addDaysIso(toIsoDate(), -hariLalu);
  const dihapus = status === DIHAPUSKAN;
  const riwayat = [
    { id: 1, jenis_aktivitas: 'registrasi_awal', tanggal_pencatatan: tanggal, kondisi_sesudah: 'Baik', lokasi_ruangan: R_GUDANG, dicatat_oleh: BIMA.nama, metode_pencatatan: 'import', catatan: 'Barang didaftarkan dari berita acara penerimaan.' },
  ];
  if (pemegang) {
    riwayat.push({ id: 2, jenis_aktivitas: 'mutasi_pemegang', tanggal_pencatatan: addDaysIso(tanggal, 14), pemegang_sesudah_nama: pemegang.nama, lokasi_ruangan: ruangan, dicatat_oleh: BIMA.nama, metode_pencatatan: 'manual', catatan: `Diserahkan kepada ${pemegang.nama}.` });
  }
  if (hariLalu > 300) {
    riwayat.push({ id: 3, jenis_aktivitas: 'kondisi_berkala', tanggal_pencatatan: addDaysIso(toIsoDate(), -120 - id), kondisi_sebelum: 'Baik', kondisi_sesudah: kondisi, lokasi_ruangan: ruangan, dicatat_oleh: BIMA.nama, metode_pencatatan: 'qr_scan', catatan: 'Pengecekan kondisi berkala.' });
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
    software,
    terkunci: dihapus,
    tanggal_penghapusan: dihapus ? addDaysIso(toIsoDate(), -30) : null,
    nomor_sk_penghapusan: dihapus ? 'SK-CONTOH/001' : null,
    riwayats: riwayat,
  };
};

export const buatBarangAwal = () => BARIS.map(keBarang);
