import { STATUS_PENGGUNAAN, JENIS, KONDISI, PERAN, POSISI, RUANGAN, TIPE_BARANG, labelRuangan } from '../../constants/bmnDemo.js';
import { cocokkanBarang } from '../../pages/bmn/shared/utils/parseBmnQr.js';
import { hitungSla } from '../../pages/bmn/shared/utils/hariKerja.js';
import { getData, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, idBerikut, jalankan, paginate } from './bmnResponse.js';
import { alasanDitolak, cariAtauGagal, gantiKondisiAdmin, perpindahanMenunggu, skDraftBarang, susunLampiran, tambahRiwayat, tiketAktif, wajibPeran } from './bmnHelper.js';

const AKSI = [...Object.values(JENIS), 'perpindahan', 'penghapusan'];

export const lengkapiBarang = (data, barang) => {
  const tiket = tiketAktif(data, barang.id);
  return {
    ...barang,
    tiket_aktif: tiket
      ? { id: tiket.id, nomor_pengajuan: tiket.nomor_pengajuan, posisi: tiket.posisi, sla: hitungSla(tiket) }
      : null,
    perpindahan_menunggu: perpindahanMenunggu(data, barang.id) ?? null,
    sk_draft: skDraftBarang(data, barang.id)?.nomor_sk ?? null,
    larangan: Object.fromEntries(AKSI.map((aksi) => [aksi, alasanDitolak(data, barang, aksi)])),
  };
};

/** `arsip` true hanya menampilkan barang yang sudah dihapuskan; selain itu hanya barang aktif. */
const saring = (data, { search, kategori, kondisi, tipe, arsip = false } = {}) =>
  data.barangs
    .filter(
      (b) =>
        b.terkunci === arsip &&
        (!kategori || b.kategori === kategori) &&
        (!tipe || b.jenis_bmn === tipe) &&
        (!kondisi || b.kondisi === kondisi) &&
        cocokTeks(search, b.nama_barang, b.nama_lain, b.jenis_bmn, b.merk, b.kode_barang, b.nup, `${b.kode_barang}.${b.nup}`, b.nama_pengguna, b.lokasi_ruangan)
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
    per_kondisi: KONDISI.map(({ value }) => ({ kondisi: value, jumlah: isi.filter((b) => b.kondisi === value).length })),
    lewat_sla: isi.some((b) => b.tiket_aktif?.sla.lewat),
  }));
};

/** Jumlah untuk pill filter: mengikuti pencarian dan filter lain, tetapi bukan pill yang aktif. */
const hitungPill = (data, params) => {
  const aktif = saring(data, { ...params, kategori: '', arsip: false });
  const tik = aktif.filter((b) => b.kategori === 'tik').length;
  return { aktif: aktif.length, tik, non_tik: aktif.length - tik, arsip: saring(data, { ...params, kategori: '', arsip: true }).length };
};

export const getBarangs = (params = {}) =>
  jalankan(() => {
    const data = getData();
    return { ...paginate(saring(data, params), params), jumlah: hitungPill(data, params) };
  });

/** Kelompok `orang` atau `ruangan` untuk tab Monitoring. Barang yang sudah dihapuskan tidak ikut. */
export const getBarangPerKelompok = (kelompok, params = {}) =>
  jalankan(() => {
    const aktif = saring(getData(), params);
    const hasil = kelompok === 'orang'
      ? kelompokkan(aktif, (b) => b.nama_pengguna ?? 'Belum Ditetapkan')
      : kelompokkan(aktif, (b) => b.lokasi_ruangan ?? 'Lokasi belum diisi');
    const lengkap = hasil.map((g) => ({ ...g, ruangan_id: RUANGAN.find((r) => labelRuangan(r) === g.nama)?.id ?? null }));
    return {
      ...paginate(lengkap.sort((a, b) => a.nama.localeCompare(b.nama, 'id')), params),
      jumlah: hitungPill(getData(), params),
    };
  });

export const getBarangSummary = () =>
  jalankan(() => {
    const data = getData();
    const aktif = data.barangs.filter((b) => !b.terkunci);
    return {
      total_barang: aktif.length,
      total_tik: aktif.filter((b) => b.kategori === 'tik').length,
      total_non_tik: aktif.filter((b) => b.kategori === 'non_tik').length,
      per_kondisi: Object.fromEntries(KONDISI.map(({ value }) => [value, aktif.filter((b) => b.kondisi === value).length])),
      total_dihapuskan: data.barangs.length - aktif.length,
      lewat_sla: data.pengajuans.filter((p) => hitungSla(p).lewat).length,
    };
  });

/** Pilihan filter tipe: daftar baku ditambah tipe lain yang masuk lewat import. */
export const getTipeBarang = () =>
  jalankan(() => {
    const lain = [...new Set(getData().barangs.map((b) => b.jenis_bmn))].filter((t) => !TIPE_BARANG.includes(t));
    return [...TIPE_BARANG, ...lain.sort()];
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

/** Usulan pengadaan yang sudah diterima dan barangnya belum didaftarkan. */
export const bisaDidaftarkan = (p) =>
  p.jenis_pengajuan === JENIS.PENGADAAN && p.posisi === POSISI.SELESAI && p.status === 'selesai' && !p.barang_didaftarkan_ids?.length;

const FIELD_UBAH = ['kategori', 'jenis_bmn', 'nama_barang', 'merk', 'tipe', 'tanggal_perolehan', 'nilai_perolehan', 'lokasi_ruangan', 'software', 'spesifikasi', 'nama_lain', 'foto', 'nota_pembelian'];

const berkasBerbeda = (a, b) => (a?.id ?? a?.url) !== (b?.id ?? b?.url);

/** Menambah banyak barang sekaligus. Dipakai tambah satuan, bulk, import, dan usulan pengadaan. */
const tambahBarangs = (daftar, metode, pengajuanId) =>
  ubahData((data) => {
    const usulan = pengajuanId ? cariAtauGagal(data.pengajuans, pengajuanId, 'Usulan') : null;
    if (usulan && !bisaDidaftarkan(usulan)) throw new BmnError('Barang dari usulan ini sudah didaftarkan atau usulannya belum diterima.');
    const terpakai = new Set(data.barangs.map((b) => `${b.kode_barang}.${b.nup}`));
    const token = new Set(data.barangs.map((b) => b.qr_token));
    const baru = daftar.map((isi) => {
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
        spesifikasi: '',
        nama_lain: '',
        foto: null,
        nota_pembelian: null,
        usulan_penghapusan: null,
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
        catatan: usulan ? `Barang didaftarkan dari usulan ${usulan.nomor_pengajuan}.` : 'Barang didaftarkan ke data master.',
        lampiran: susunLampiran(['Foto barang', barang.foto], ['Nota pembelian', barang.nota_pembelian]),
      });
      data.barangs.push(barang);
      return barang;
    });
    if (usulan) usulan.barang_didaftarkan_ids = baru.map((b) => b.id);
    return baru;
  });

export const createBarangs = (daftar, metode = 'manual', pengajuanId = null) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return tambahBarangs(daftar, metode, pengajuanId);
  }, `${daftar.length} barang berhasil ditambahkan.`);

export const updateBarang = (id, isi) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const barang = cariAtauGagal(data.barangs, id, 'Barang');
      if (barang.terkunci) throw new BmnError('Barang sudah dihapuskan dan terkunci.');
      const baru = (field) => (berkasBerbeda(isi[field], barang[field]) ? isi[field] : null);
      const lampiran = susunLampiran(['Foto barang', baru('foto')], ['Nota pembelian', baru('nota_pembelian')]);
      FIELD_UBAH.filter((f) => f in isi).forEach((f) => { barang[f] = isi[f]; });
      const riwayat = { metode_pencatatan: 'manual', catatan: 'Data master barang diperbarui.', lampiran };
      if (isi.kondisi && isi.kondisi !== barang.kondisi) gantiKondisiAdmin(data, barang, isi.kondisi, riwayat);
      else tambahRiwayat(barang, { jenis_aktivitas: 'data_master', ...riwayat });
      return barang;
    });
  }, 'Data barang berhasil diperbarui.');

/** NUP berikutnya untuk sebuah kode barang. */
export const nupBerikutnya = (kodeBarang) =>
  getData().barangs.filter((b) => b.kode_barang === kodeBarang).reduce((max, b) => Math.max(max, b.nup), 0) + 1;

export const kodeNupTerdaftar = () => new Set(getData().barangs.map((b) => `${b.kode_barang}.${b.nup}`));
