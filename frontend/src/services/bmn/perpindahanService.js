import { PERAN } from '../../constants/bmnDemo.js';
import { getData, getPeran, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, idBerikut, jalankan } from './bmnResponse.js';
import {
  alasanDitolak, cariAtauGagal, kabariPegawai, kirimNotifikasi, tambahRiwayat, wajibPeran,
} from './bmnHelper.js';

const terapkan = (barang, laporan) => {
  barang.lokasi_ruangan = laporan.tujuan;
  tambahRiwayat(barang, {
    jenis_aktivitas: 'perpindahan_lokasi',
    metode_pencatatan: laporan.metode,
    catatan: `Pindah dari ${laporan.asal ?? 'lokasi belum diisi'} ke ${laporan.tujuan}, dilaporkan ${laporan.pelapor_nama}.${laporan.catatan ? ` ${laporan.catatan}` : ''}`,
  });
};

/**
 * Melaporkan perpindahan permanen (lebih dari 1 bulan). Pemegang tidak berubah di sini.
 *
 * Laporan Pegawai dan Admin TI menunggu persetujuan Admin BMN; lokasi belum berubah.
 * Bila dicatat Admin BMN sendiri, lokasi langsung berubah.
 */
export const laporkanPerpindahan = async (barangId, { lokasi_ruangan: tujuan, catatan, metode = 'manual' }) => {
  const olehAdmin = getPeran() === PERAN.ADMIN_BMN;
  return jalankan(
    () =>
      ubahData((data) => {
        const barang = cariAtauGagal(data.barangs, barangId, 'Barang');
        const alasan = alasanDitolak(data, barang, 'perpindahan');
        if (alasan) throw new BmnError(alasan);
        if (!tujuan) throw new BmnError('Ruangan tujuan wajib dipilih.', { lokasi_ruangan: ['Ruangan tujuan wajib dipilih.'] });
        if (tujuan === barang.lokasi_ruangan) {
          throw new BmnError('Ruangan tujuan sama dengan lokasi sekarang.', { lokasi_ruangan: ['Pilih ruangan yang berbeda.'] });
        }

        const { nama, nip } = getProfil();
        const sekarang = new Date().toISOString();
        const laporan = {
          id: idBerikut(data.perpindahans),
          barang_id: barang.id,
          asal: barang.lokasi_ruangan,
          tujuan,
          catatan: catatan?.trim() || null,
          metode,
          pelapor_nama: nama,
          pelapor_nip: nip,
          dilaporkan_pada: sekarang,
          status: olehAdmin ? 'disetujui' : 'menunggu',
          diputuskan_oleh: olehAdmin ? nama : null,
          diputuskan_pada: olehAdmin ? sekarang : null,
          alasan_tolak: null,
        };
        data.perpindahans.push(laporan);
        if (olehAdmin) terapkan(barang, laporan);
        else {
          kirimNotifikasi(
            data,
            PERAN.ADMIN_BMN,
            'Perpindahan menunggu persetujuan',
            `${nama}: ${barang.nama_barang} (NUP ${barang.nup}) ke ${tujuan}.`,
            `/bmn/monitoring?perpindahan=${laporan.id}`
          );
        }
        return laporan;
      }),
    olehAdmin ? 'Lokasi barang sudah diperbarui.' : 'Laporan terkirim. Lokasi berubah setelah disetujui Admin BMN.'
  );
};

export const getPerpindahanMenunggu = () =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    const data = getData();
    return data.perpindahans
      .filter((p) => p.status === 'menunggu')
      .map((p) => ({ ...p, barang: data.barangs.find((b) => b.id === p.barang_id) }));
  });

const putuskan = (id, status, message, kerja) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    return ubahData((data) => {
      const laporan = cariAtauGagal(data.perpindahans, id, 'Laporan perpindahan');
      if (laporan.status !== 'menunggu') throw new BmnError('Laporan ini sudah diputuskan.');
      const barang = cariAtauGagal(data.barangs, laporan.barang_id, 'Barang');
      Object.assign(laporan, { status, diputuskan_oleh: getProfil().nama, diputuskan_pada: new Date().toISOString() });
      kerja(barang, laporan, data);
      kabariPegawai(
        data,
        laporan.pelapor_nip,
        `Perpindahan ${status}`,
        `${barang.nama_barang} (NUP ${barang.nup}) ke ${laporan.tujuan}.${laporan.alasan_tolak ? ` Alasan: ${laporan.alasan_tolak}` : ''}`,
        `/bmn/monitoring?barang=${barang.id}`
      );
      return laporan;
    });
  }, message);

export const setujuiPerpindahan = (id) =>
  putuskan(id, 'disetujui', 'Perpindahan disetujui. Lokasi barang sudah diperbarui.', (barang, laporan, data) => {
    // Status laporan sudah "disetujui", jadi yang diperiksa tinggal kunci dan peminjaman
    const alasan = alasanDitolak(data, barang, 'perpindahan');
    if (alasan) throw new BmnError(`${alasan} Tolak laporan ini.`);
    if (barang.lokasi_ruangan !== laporan.asal) {
      throw new BmnError('Lokasi barang sudah berubah sejak dilaporkan. Tolak laporan ini, lalu minta laporan baru.');
    }
    terapkan(barang, laporan);
  });

export const tolakPerpindahan = (id, alasan) =>
  putuskan(id, 'ditolak', 'Laporan perpindahan ditolak.', (_BARANG, laporan) => {
    if (!alasan?.trim()) throw new BmnError('Alasan penolakan wajib diisi.');
    laporan.alasan_tolak = alasan.trim();
  });
