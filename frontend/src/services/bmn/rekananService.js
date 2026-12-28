import { PERAN } from '../../constants/bmnDemo.js';
import { getData, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, idBerikut, jalankan, paginate } from './bmnResponse.js';
import { cariAtauGagal, wajibPeran } from './bmnHelper.js';

// TODO(konfirmasi tim BMN #4): cakupan rekanan, hanya servis atau termasuk vendor pengadaan.

/** `status`: semua, aktif, atau nonaktif. */
export const getRekanans = ({ search, status = 'semua', ...params } = {}) =>
  jalankan(() => {
    const semua = getData().rekanans.filter((r) => cocokTeks(search, r.nama, r.bidang, r.kontak));
    const aktif = semua.filter((r) => r.aktif);
    const nonaktif = semua.filter((r) => !r.aktif);
    return {
      ...paginate({ aktif, nonaktif }[status] ?? semua, params),
      jumlah: { semua: semua.length, aktif: aktif.length, nonaktif: nonaktif.length },
    };
  });

export const simpanRekanan = (id, isi) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const kembar = data.rekanans.some((r) => r.id !== id && r.nama.toLowerCase() === isi.nama.toLowerCase());
      if (kembar) throw new BmnError('Nama rekanan sudah terdaftar.', { nama: ['Nama rekanan sudah terdaftar.'] });
      if (id) return Object.assign(cariAtauGagal(data.rekanans, id, 'Rekanan'), isi);
      const rekanan = { ...isi, id: idBerikut(data.rekanans) };
      data.rekanans.push(rekanan);
      return rekanan;
    });
  }, 'Data rekanan berhasil disimpan.');

export const hapusRekanan = (id) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      if (data.pengajuans.some((p) => p.riwayat_rekanan?.some((r) => r.rekanan_id === id))) {
        throw new BmnError('Rekanan pernah menangani perbaikan, jadi tidak dapat dihapus. Nonaktifkan saja.');
      }
      data.rekanans = data.rekanans.filter((r) => r.id !== id);
      return null;
    });
  }, 'Rekanan berhasil dihapus.');
