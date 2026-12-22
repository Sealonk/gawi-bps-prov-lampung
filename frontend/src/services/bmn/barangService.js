import { STATUS_PENGGUNAAN, JENIS, PERAN } from '../../constants/bmnDemo.js';
import { cocokkanBarang } from '../../pages/bmn/shared/utils/parseBmnQr.js';
import { hitungSla } from '../../pages/bmn/shared/utils/hariKerja.js';
import { getData, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, idBerikut, jalankan, paginate } from './bmnResponse.js';
import { alasanDitolak, cariAtauGagal, tambahRiwayat, tiketAktif, wajibPeran } from './bmnHelper.js';

const AKSI = [...Object.values(JENIS), 'perpindahan', 'penghapusan'];

const lengkapiBarang = (data, barang) => {
  const tiket = tiketAktif(data, barang.id);
  return {
    ...barang,
    tiket_aktif: tiket
      ? { id: tiket.id, nomor_pengajuan: tiket.nomor_pengajuan, posisi: tiket.posisi, sla: hitungSla(tiket) }
      : null,
    larangan: Object.fromEntries(AKSI.map((aksi) => [aksi, alasanDitolak(data, barang, aksi)])),
  };
};

const saring = (data, { search, kategori, kondisi } = {}) =>
  data.barangs
    .filter(
      (b) =>
        (!kategori || b.kategori === kategori) &&
        (!kondisi || b.kondisi === kondisi) &&
        cocokTeks(search, b.nama_barang, b.kode_barang, b.nup, `${b.kode_barang}.${b.nup}`, b.nama_pengguna, b.lokasi_ruangan)
    )
    .map((b) => lengkapiBarang(data, b));

const kelompokkan = (barangs, ambilKunci) => {
  const grup = new Map();
  barangs.forEach((b) => {
    const kunci = ambilKunci(b);
    grup.set(kunci, [...(grup.get(kunci) ?? []), b]);
  });
  return [...grup].map(([nama, isi]) => ({
    nama,
    barangs: isi,
    total: isi.length,
    baik: isi.filter((b) => b.kondisi === 'Baik').length,
    rusak: isi.filter((b) => b.kondisi !== 'Baik').length,
    lewat_sla: isi.some((b) => b.tiket_aktif?.sla.lewat),
  }));
};

export const getBarangs = (params = {}) =>
  jalankan(() => paginate(saring(getData(), params), params));

/** Kelompok `orang` atau `ruangan` untuk tab Monitoring. Barang yang sudah dihapuskan tidak ikut. */
export const getBarangPerKelompok = (kelompok, params = {}) =>
  jalankan(() => {
    const aktif = saring(getData(), params).filter((b) => !b.terkunci);
    const hasil = kelompok === 'orang'
      ? kelompokkan(aktif, (b) => b.nama_pengguna ?? 'Belum Ditetapkan')
      : kelompokkan(aktif, (b) => b.lokasi_ruangan ?? 'Lokasi belum diisi');
    return paginate(hasil.sort((a, b) => a.nama.localeCompare(b.nama, 'id')), params);
  });

export const getBarangSummary = () =>
  jalankan(() => {
    const data = getData();
    const aktif = data.barangs.filter((b) => !b.terkunci);
    const hitung = (kondisi) => aktif.filter((b) => b.kondisi === kondisi).length;
    return {
      total_barang: aktif.length,
      total_tik: aktif.filter((b) => b.kategori === 'tik').length,
      total_non_tik: aktif.filter((b) => b.kategori === 'non_tik').length,
      kondisi_baik: hitung('Baik'),
      kondisi_rusak_ringan: hitung('Rusak Ringan'),
      kondisi_rusak_berat: hitung('Rusak Berat'),
      total_dihapuskan: data.barangs.length - aktif.length,
      lewat_sla: data.pengajuans.filter((p) => hitungSla(p).lewat).length,
    };
  });

export const getBarang = (id) =>
  jalankan(() => {
    const data = getData();
    return lengkapiBarang(data, cariAtauGagal(data.barangs, id, 'Barang'));
  });

export const getBarangByIds = (ids) =>
  jalankan(() => {
    const data = getData();
    return ids.map((id) => lengkapiBarang(data, cariAtauGagal(data.barangs, id, 'Barang')));
  });

/** Pencarian lewat QR baru, QR lama, atau kode manual. */
export const scanBarang = (input) =>
  jalankan(() => {
    const data = getData();
    const cocok = cocokkanBarang(data.barangs, input);
    if (cocok.length === 0) {
      throw new BmnError('Kode tidak dikenali atau barang belum terdaftar.', {}, 404);
    }
    return cocok.map((b) => lengkapiBarang(data, b));
  });

const TOKEN_ALFABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const buatToken = (dipakai) => {
  let token;
  do {
    token = `BMN-${Array.from({ length: 10 }, () => TOKEN_ALFABET[Math.floor(Math.random() * TOKEN_ALFABET.length)]).join('')}`;
  } while (dipakai.has(token));
  dipakai.add(token);
  return token;
};

const FIELD_UBAH = ['kategori', 'jenis_bmn', 'nama_barang', 'merk', 'tipe', 'kondisi', 'tanggal_perolehan', 'nilai_perolehan', 'lokasi_ruangan', 'software'];

/** Menambah banyak barang sekaligus. Dipakai tambah satuan, bulk, dan import. */
const tambahBarangs = (daftar, metode) =>
  ubahData((data) => {
    const terpakai = new Set(data.barangs.map((b) => `${b.kode_barang}.${b.nup}`));
    const token = new Set(data.barangs.map((b) => b.qr_token));
    return daftar.map((isi) => {
      const kunci = `${isi.kode_barang}.${isi.nup}`;
      if (terpakai.has(kunci)) {
        throw new BmnError(`Kode ${isi.kode_barang} NUP ${isi.nup} sudah terdaftar.`, { nup: ['NUP sudah terdaftar.'] });
      }
      terpakai.add(kunci);
      const barang = {
        satuan_kerja_kode: '1800',
        kondisi: 'Baik',
        catatan: null,
        software: [],
        lokasi_ruangan: null,
        nama_pengguna: null,
        pegawai_nip_baru: null,
        ...isi,
        id: idBerikut(data.barangs),
        qr_token: buatToken(token),
        qr_lama: kunci,
        status_penggunaan: isi.nama_pengguna ? STATUS_PENGGUNAAN.DIGUNAKAN : STATUS_PENGGUNAAN.TERSEDIA,
        terkunci: false,
        riwayats: [],
      };
      tambahRiwayat(barang, {
        jenis_aktivitas: 'registrasi_awal',
        kondisi_sesudah: barang.kondisi,
        pemegang_sesudah_nama: barang.nama_pengguna,
        metode_pencatatan: metode,
        catatan: 'Barang didaftarkan ke data master.',
      });
      data.barangs.push(barang);
      return barang;
    });
  });

export const createBarangs = (daftar, metode = 'manual') =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return tambahBarangs(daftar, metode);
  }, `${daftar.length} barang berhasil ditambahkan.`);

export const updateBarang = (id, isi) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const barang = cariAtauGagal(data.barangs, id, 'Barang');
      if (barang.terkunci) throw new BmnError('Barang sudah dihapuskan dan terkunci.');
      const kondisiLama = barang.kondisi;
      FIELD_UBAH.filter((f) => f in isi).forEach((f) => { barang[f] = isi[f]; });
      tambahRiwayat(barang, {
        jenis_aktivitas: 'kondisi_berkala',
        kondisi_sebelum: kondisiLama,
        kondisi_sesudah: barang.kondisi,
        metode_pencatatan: 'manual',
        catatan: 'Data master barang diperbarui.',
      });
      return barang;
    });
  }, 'Data barang berhasil diperbarui.');

/** NUP berikutnya untuk sebuah kode barang. */
export const nupBerikutnya = (kodeBarang) =>
  getData().barangs.filter((b) => b.kode_barang === kodeBarang).reduce((max, b) => Math.max(max, b.nup), 0) + 1;

export const kodeNupTerdaftar = () => new Set(getData().barangs.map((b) => `${b.kode_barang}.${b.nup}`));
