import { PERAN, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { getData, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, idBerikut, jalankan, paginate } from './bmnResponse.js';
import { alasanDitolak, cariAtauGagal, tambahRiwayat, wajibPeran } from './bmnHelper.js';

const lengkapi = (data, h) => ({ ...h, barang: data.barangs.find((b) => b.id === h.bmn_barang_id) ?? null });

export const getPenghapusans = ({ search, status, ...params } = {}) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    const data = getData();
    const dasar = data.penghapusans
      .map((h) => lengkapi(data, h))
      .filter((h) => cocokTeks(search, h.barang?.nama_barang, h.barang?.nup, h.nomor_sk_penghapusan));
    const jumlah = { semua: dasar.length, draf: 0, selesai: 0 };
    dasar.forEach((h) => { jumlah[h.status] += 1; });
    const hasil = dasar.filter((h) => !status || status === 'semua' || h.status === status).sort((a, b) => b.id - a.id);
    return { ...paginate(hasil, params), jumlah };
  });

/** Barang Rusak Berat yang belum diproses penghapusannya. */
export const getKandidatPenghapusan = () =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    const data = getData();
    return data.barangs.filter((b) => !alasanDitolak(data, b, 'penghapusan'));
  });

export const simpanPenghapusan = (id, isi) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      if (id) {
        const lama = cariAtauGagal(data.penghapusans, id, 'Data penghapusan');
        if (lama.status !== 'draf') throw new BmnError('Penghapusan sudah selesai dan tidak dapat diubah.');
        return Object.assign(lama, isi, { bmn_barang_id: lama.bmn_barang_id });
      }
      const barang = cariAtauGagal(data.barangs, isi.bmn_barang_id, 'Barang');
      const alasan = alasanDitolak(data, barang, 'penghapusan');
      if (alasan) throw new BmnError(alasan);
      const baru = {
        ...isi,
        id: idBerikut(data.penghapusans),
        status: 'draf',
        dibuat_oleh: getProfil().nama,
        created_at: new Date().toISOString(),
      };
      data.penghapusans.push(baru);
      return baru;
    });
  }, 'Draft penghapusan tersimpan.');

export const hapusDraftPenghapusan = (id) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const item = cariAtauGagal(data.penghapusans, id, 'Data penghapusan');
      if (item.status !== 'draf') throw new BmnError('Hanya draft yang dapat dihapus.');
      data.penghapusans = data.penghapusans.filter((h) => h !== item);
      return null;
    });
  }, 'Draft penghapusan dihapus.');

/** Menyelesaikan penghapusan. Barang langsung terkunci, historinya tetap tersimpan. */
export const selesaikanPenghapusan = (id) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const item = cariAtauGagal(data.penghapusans, id, 'Data penghapusan');
      if (item.status !== 'draf') throw new BmnError('Penghapusan sudah selesai.');
      if (!item.nomor_sk_penghapusan || !item.tanggal_penghapusan) {
        throw new BmnError('Nomor SK dan tanggal penghapusan wajib diisi sebelum diselesaikan.');
      }
      const barang = cariAtauGagal(data.barangs, item.bmn_barang_id, 'Barang');
      tambahRiwayat(barang, {
        jenis_aktivitas: 'penghapusan',
        pemegang_sebelum_nama: barang.nama_pengguna,
        catatan: `${item.metode} dengan SK ${item.nomor_sk_penghapusan}.`,
      });
      Object.assign(barang, {
        status_penggunaan: STATUS_PENGGUNAAN.DIHAPUSKAN,
        nama_pengguna: null,
        pegawai_nip_baru: null,
        nomor_sk_penghapusan: item.nomor_sk_penghapusan,
        tanggal_penghapusan: item.tanggal_penghapusan,
        terkunci: true,
      });
      item.status = 'selesai';
      return lengkapi(data, item);
    });
  }, 'Penghapusan selesai. Barang sudah terkunci.');
