import { KONDISI_BARANG, PERAN, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { getData, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, idBerikut, jalankan, paginate } from './bmnResponse.js';
import { alasanDitolak, cariAtauGagal, pindahKeGudang, skDraftBarang, tambahRiwayat, wajibPeran } from './bmnHelper.js';

const khususAdmin = (kerja, message) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return kerja();
  }, message);

const lengkapiUsulan = (data, b) => ({
  ...b,
  alasan_belum_bisa: alasanDitolak(data, b, 'penghapusan'),
  sk_draft: skDraftBarang(data, b.id)?.nomor_sk ?? null,
});

/** Aksi massal yang berlaku untuk sebuah barang: `tandai`, `batalkan`, atau null bila tidak ada. */
const aksiUsulan = (b) => {
  if (b.usulan_penghapusan) return b.sk_draft ? null : 'batalkan';
  return b.alasan_belum_bisa ? null : 'tandai';
};

const daftarPenampungan = (data) =>
  data.barangs
    .filter((b) => b.kondisi === KONDISI_BARANG.RUSAK_BERAT && !b.terkunci)
    .map((b) => lengkapiUsulan(data, b))
    .map((b) => ({ ...b, aksi_usulan: aksiUsulan(b) }));

/**
 * Semua barang Rusak Berat yang belum dihapuskan. `status`: semua, belum, atau diusulkan.
 *
 * `bisa_dipilih` memuat barang di semua halaman tabel, untuk "Tandai Semua".
 * `aksi_per_barang` memuat aksi setiap barang tanpa terpengaruh filter, untuk menghitung pilihan.
 */
export const getPenampungan = ({ search, status, ...params } = {}) =>
  khususAdmin(() => {
    const semua = daftarPenampungan(getData());
    const dasar = semua.filter((b) => cocokTeks(search, b.nama_barang, b.nama_lain, b.kode_barang, b.nup, b.nama_pengguna));
    const diusulkan = dasar.filter((b) => b.usulan_penghapusan);
    const belum = dasar.filter((b) => !b.usulan_penghapusan);
    const hasil = { diusulkan, belum }[status] ?? dasar;
    return {
      ...paginate(hasil, params),
      jumlah: { semua: dasar.length, belum: belum.length, diusulkan: diusulkan.length },
      bisa_dipilih: hasil.filter((b) => b.aksi_usulan).map((b) => b.id),
      aksi_per_barang: Object.fromEntries(semua.map((b) => [b.id, b.aksi_usulan])),
    };
  });

/**
 * Kerangka aksi massal. Pilihan boleh campuran: hanya barang yang sesuai `aksi` yang diproses,
 * sisanya dilewati tanpa menggagalkan yang lain.
 */
const prosesUsulan = (ids, aksi, pesan, kerja) =>
  khususAdmin(
    () =>
      ubahData((data) => {
        const boleh = new Map(daftarPenampungan(data).map((b) => [b.id, b.aksi_usulan]));
        const diproses = [...new Set(ids)].filter((id) => boleh.get(id) === aksi);
        if (diproses.length === 0) throw new BmnError('Tidak ada barang terpilih yang dapat diproses.');
        diproses.forEach((id) => kerja(cariAtauGagal(data.barangs, id, 'Barang')));
        return { diproses, dilewati: new Set(ids).size - diproses.length };
      }),
    ({ diproses, dilewati }) => `${diproses.length} ${pesan}${dilewati > 0 ? ` ${dilewati} barang lain dilewati karena statusnya tidak sesuai.` : ''}`
  );

/** Menandai Diusulkan sekaligus menarik barang ke Admin BMN / Gudang BMN. */
export const tandaiDiusulkan = (ids) =>
  prosesUsulan(ids, 'tandai', 'barang ditandai Diusulkan.', (barang) => {
    pindahKeGudang(barang, 'Diusulkan untuk dihapuskan, barang ditarik ke Gudang BMN.');
    barang.usulan_penghapusan = { oleh: getProfil().nama, pada: new Date().toISOString() };
  });

/** Usulan batal, tetapi barang tetap di Gudang BMN dan di Penampungan. */
export const batalkanUsulan = (ids) =>
  prosesUsulan(ids, 'batalkan', 'usulan dibatalkan. Barang tetap di Penampungan.', (barang) => {
    barang.usulan_penghapusan = null;
    tambahRiwayat(barang, { jenis_aktivitas: 'usulan_penghapusan', catatan: 'Usulan penghapusan dibatalkan.' });
  });

const lengkapiSk = (data, sk) => ({
  ...sk,
  barangs: sk.barang_ids.map((id) => data.barangs.find((b) => b.id === id)).filter(Boolean),
});

/** `status`: semua, draf, atau selesai. */
export const getSkPenghapusans = ({ search, status = 'semua', ...params } = {}) =>
  khususAdmin(() => {
    const data = getData();
    const dasar = data.sk_penghapusans
      .map((sk) => lengkapiSk(data, sk))
      .filter((sk) => cocokTeks(search, sk.nomor_sk, ...sk.barangs.map((b) => b.nama_barang)))
      .sort((a, b) => b.id - a.id);
    const draf = dasar.filter((sk) => sk.status === 'draf');
    const selesai = dasar.filter((sk) => sk.status === 'selesai');
    return {
      ...paginate({ draf, selesai }[status] ?? dasar, params),
      jumlah: { semua: dasar.length, draf: draf.length, selesai: selesai.length },
    };
  });

/** Barang yang boleh masuk SK: sudah diusulkan dan belum ada di draft SK lain. */
const bolehMasukSk = (data, barang, skId) => {
  const sk = skDraftBarang(data, barang.id);
  return Boolean(barang.usulan_penghapusan) && !alasanDitolak(data, barang, 'penghapusan') && (!sk || sk.id === skId);
};

export const getKandidatSk = (skId) =>
  khususAdmin(() => {
    const data = getData();
    return data.barangs.filter((b) => bolehMasukSk(data, b, skId));
  });

export const simpanSk = (id, { nomor_sk: nomor, tanggal_sk: tanggal, dokumen, barang_ids: ids }) =>
  khususAdmin(
    () =>
      ubahData((data) => {
        const nomorSk = nomor?.trim();
        if (!nomorSk) throw new BmnError('Nomor SK wajib diisi.', { nomor_sk: ['Nomor SK wajib diisi.'] });
        if (!tanggal) throw new BmnError('Tanggal SK wajib diisi.', { tanggal_sk: ['Tanggal SK wajib diisi.'] });
        if (!ids?.length) throw new BmnError('Pilih minimal satu barang.');
        if (data.sk_penghapusans.some((sk) => sk.id !== id && sk.nomor_sk.toLowerCase() === nomorSk.toLowerCase())) {
          throw new BmnError('Nomor SK sudah dipakai.', { nomor_sk: ['Nomor SK sudah dipakai.'] });
        }
        ids.forEach((barangId) => {
          const barang = cariAtauGagal(data.barangs, barangId, 'Barang');
          if (!bolehMasukSk(data, barang, id)) throw new BmnError(`${barang.nama_barang} (NUP ${barang.nup}) belum diusulkan atau sudah ada di SK lain.`);
        });

        const isi = { nomor_sk: nomorSk, tanggal_sk: tanggal, dokumen: dokumen ?? null, barang_ids: ids };
        if (id) {
          const lama = cariAtauGagal(data.sk_penghapusans, id, 'SK penghapusan');
          if (lama.status !== 'draf') throw new BmnError('SK sudah selesai dan tidak dapat diubah.');
          return Object.assign(lama, isi);
        }
        const baru = { ...isi, id: idBerikut(data.sk_penghapusans), status: 'draf', dibuat_oleh: getProfil().nama, created_at: new Date().toISOString() };
        data.sk_penghapusans.push(baru);
        return baru;
      }),
    'Draft SK penghapusan tersimpan.'
  );

export const hapusDraftSk = (id) =>
  khususAdmin(
    () =>
      ubahData((data) => {
        const sk = cariAtauGagal(data.sk_penghapusans, id, 'SK penghapusan');
        if (sk.status !== 'draf') throw new BmnError('Hanya draft yang dapat dihapus.');
        data.sk_penghapusans = data.sk_penghapusans.filter((item) => item !== sk);
        return null;
      }),
    'Draft SK dihapus. Barangnya tetap berstatus Diusulkan.'
  );

/** Menyelesaikan SK: semua barangnya terkunci. Bila satu barang gagal, tidak ada yang berubah. */
export const selesaikanSk = (id) =>
  khususAdmin(
    () =>
      ubahData((data) => {
        const sk = cariAtauGagal(data.sk_penghapusans, id, 'SK penghapusan');
        if (sk.status !== 'draf') throw new BmnError('SK sudah selesai.');
        sk.barang_ids.forEach((barangId) => {
          const barang = cariAtauGagal(data.barangs, barangId, 'Barang');
          if (!bolehMasukSk(data, barang, sk.id)) throw new BmnError(`${barang.nama_barang} (NUP ${barang.nup}) tidak lagi memenuhi syarat penghapusan.`);
          tambahRiwayat(barang, {
            jenis_aktivitas: 'penghapusan',
            pemegang_sebelum_nama: barang.nama_pengguna,
            catatan: `Dihapuskan dengan SK nomor ${sk.nomor_sk}.`,
          });
          Object.assign(barang, {
            status_penggunaan: STATUS_PENGGUNAAN.DIHAPUSKAN,
            nama_pengguna: null,
            pegawai_nip_baru: null,
            nomor_sk_penghapusan: sk.nomor_sk,
            tanggal_penghapusan: sk.tanggal_sk,
            terkunci: true,
          });
        });
        sk.status = 'selesai';
        return lengkapiSk(data, sk);
      }),
    'SK selesai. Semua barangnya sudah dihapuskan dan terkunci.'
  );
