import { GUDANG_BMN, KONDISI_BARANG, PERAN, POSISI, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, jalankan } from './bmnResponse.js';
import { cariAtauGagal, kabariPegawai, lengkapiPengajuan, wajibPeran } from './bmnHelper.js';

export const DI_ADMIN_BMN = { peran: PERAN.ADMIN_BMN, posisi: [POSISI.ADMIN_BMN] };

export const pindahPosisi = (tiket, posisi, catatan) => {
  const sekarang = new Date().toISOString();
  tiket.posisi = posisi;
  tiket.riwayat_posisi.push({ posisi, pada: sekarang, oleh: getProfil().nama, catatan });
  if (posisi === POSISI.SELESAI) {
    tiket.selesai_pada = sekarang;
    if (tiket.status !== 'ditolak') tiket.status = 'selesai';
  }
};

export const wajibIsi = (nilai, pesan) => {
  const teks = nilai?.trim();
  if (!teks) throw new BmnError(pesan);
  return teks;
};

export const statusPemakaian = (barang) => {
  if (barang.kondisi === KONDISI_BARANG.RUSAK_BERAT && barang.lokasi_ruangan === GUDANG_BMN) return STATUS_PENGGUNAAN.DISIMPAN;
  return barang.nama_pengguna ? STATUS_PENGGUNAAN.DIGUNAKAN : STATUS_PENGGUNAAN.TERSEDIA;
};

/** Kerangka semua aksi: cek peran, cek posisi, ubah data, lalu beri tahu pemohon bila selesai. */
export const aksiTiket = (id, { peran, posisi, message }, kerja) =>
  jalankan(() => {
    wajibPeran(peran);
    return ubahData((data) => {
      const tiket = cariAtauGagal(data.pengajuans, id, 'Pengajuan');
      if (!posisi.includes(tiket.posisi)) throw new BmnError('Posisi pengajuan sudah berubah. Muat ulang halaman.');
      const barangs = tiket.daftar_barang_ids.map((b) => cariAtauGagal(data.barangs, b, 'Barang'));
      kerja({ data, tiket, barangs });
      const lengkap = lengkapiPengajuan(data, tiket);
      if (tiket.posisi === POSISI.SELESAI) {
        const hasil = tiket.status === 'ditolak' ? 'ditolak' : 'selesai';
        kabariPegawai(data, tiket.pemohon_nip_baru, `Pengajuan ${hasil}`, `${lengkap.nama_barang} (${tiket.nomor_pengajuan}).`, `/bmn/pengajuan?detail=${tiket.id}`);
      }
      return lengkap;
    });
  }, message);
