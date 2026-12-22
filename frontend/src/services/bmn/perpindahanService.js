import { PERAN } from '../../constants/bmnDemo.js';
import { getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, jalankan } from './bmnResponse.js';
import { alasanDitolak, cariAtauGagal, kirimNotifikasi, tambahRiwayat } from './bmnHelper.js';

/**
 * Melaporkan perpindahan permanen (lebih dari 1 bulan).
 *
 * Lokasi dan histori langsung berubah agar posisi terkini segera terlihat, lalu Admin BMN
 * mendapat notifikasi. Pemegang tidak berubah di sini; gunakan layanan Penyerahan.
 *
 * TODO(konfirmasi tim BMN): apakah perpindahan perlu dikonfirmasi Admin BMN lebih dulu
 * sebelum lokasi berubah?
 */
export const laporkanPerpindahan = (barangId, { lokasi_ruangan: tujuan, catatan, metode = 'manual' }) =>
  jalankan(
    () =>
      ubahData((data) => {
        const barang = cariAtauGagal(data.barangs, barangId, 'Barang');
        const alasan = alasanDitolak(data, barang, 'perpindahan');
        if (alasan) throw new BmnError(alasan);
        if (!tujuan) throw new BmnError('Ruangan tujuan wajib dipilih.', { lokasi_ruangan: ['Ruangan tujuan wajib dipilih.'] });
        if (tujuan === barang.lokasi_ruangan) {
          throw new BmnError('Ruangan tujuan sama dengan lokasi sekarang.', { lokasi_ruangan: ['Pilih ruangan yang berbeda.'] });
        }

        const asal = barang.lokasi_ruangan ?? 'lokasi belum diisi';
        barang.lokasi_ruangan = tujuan;
        tambahRiwayat(barang, {
          jenis_aktivitas: 'perpindahan_lokasi',
          metode_pencatatan: metode,
          catatan: `Pindah dari ${asal} ke ${tujuan}.${catatan ? ` ${catatan}` : ''}`,
        });
        kirimNotifikasi(
          data,
          PERAN.ADMIN_BMN,
          'Barang berpindah',
          `${barang.nama_barang} (NUP ${barang.nup}) dipindahkan ${getProfil().nama} ke ${tujuan}.`,
          `/bmn/monitoring?barang=${barang.id}`
        );
        return barang;
      }),
    'Lokasi barang diperbarui dan Admin BMN sudah diberi tahu.'
  );
