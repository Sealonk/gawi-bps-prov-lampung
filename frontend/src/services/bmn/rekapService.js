import { JENIS, LABEL_HASIL, LABEL_POSISI, PERAN, POSISI } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { tanggalJam, tanggalSetempat } from '../../pages/bmn/shared/utils/waktu.js';
import { getData } from './bmnDemoStore.js';
import { jalankan } from './bmnResponse.js';
import { lengkapiPengajuan, wajibPeran } from './bmnHelper.js';

const tanggal = (iso) => (iso ? tanggalSetempat(iso) : '-');

const hasilAkhir = (p) => {
  if (p.status === 'ditolak') return `Ditolak: ${p.catatan_admin ?? '-'}`;
  if (p.posisi !== POSISI.SELESAI) return `Berjalan: ${LABEL_POSISI[p.posisi]}`;
  return LABEL_HASIL[p.hasil] ?? 'Selesai';
};

const riwayatRekanan = (p) =>
  p.riwayat_rekanan
    .map((r, i) => `${i + 1}. ${r.nama} (${tanggal(r.mulai)} - ${r.selesai ? tanggal(r.selesai) : 'sekarang'})${r.hasil ? `: ${r.hasil}` : ''}${r.alasan ? `, ${r.alasan}` : ''}`)
    .join('\n') || '-';

const statusFoto = (p) => {
  const ada = [p.foto_barang && 'foto barang', p.foto_nup && 'foto NUP'].filter(Boolean);
  return ada.length === 2 ? 'Lengkap (barang dan NUP)' : ada.length === 1 ? `Hanya ${ada[0]}` : 'Tidak ada';
};

/** Kolom rekap, dipakai bersama oleh pratinjau, Excel, dan cetak. */
export const KOLOM_REKAP = [
  { key: 'nomor', label: 'Nomor', lebar: 20 },
  { key: 'tanggal', label: 'Tanggal', lebar: 14 },
  { key: 'pengaju', label: 'Pengaju', lebar: 20 },
  { key: 'barang', label: 'Barang / NUP', lebar: 30 },
  { key: 'keluhan', label: 'Keluhan', lebar: 32 },
  { key: 'foto', label: 'Foto bukti', lebar: 18 },
  { key: 'rekomendasi', label: 'Rekomendasi TI', lebar: 34 },
  { key: 'penulis_rekomendasi', label: 'Penulis rekomendasi', lebar: 24 },
  { key: 'rekanan', label: 'Riwayat rekanan', lebar: 42 },
  { key: 'eksekutor', label: 'Admin BMN', lebar: 18 },
  { key: 'hasil', label: 'Hasil akhir', lebar: 26 },
  { key: 'nota', label: 'Nota perbaikan', lebar: 22 },
];

const keBaris = (p) => ({
  id: p.id,
  nomor: p.nomor_pengajuan,
  tanggal: tanggal(p.diajukan_pada),
  pengaju: p.pemohon_nama,
  barang: `${p.nama_barang}\n${p.barang?.kode_barang}.${p.barang?.nup}`,
  keluhan: p.keperluan,
  foto: statusFoto(p),
  rekomendasi: p.rekomendasi_tim_ti ?? (p.kategori === 'tik' ? 'Belum diisi' : 'Tidak perlu (Non-TIK)'),
  penulis_rekomendasi: p.rekomendasi_ti_oleh ? `${p.rekomendasi_ti_oleh}, ${tanggalJam(p.rekomendasi_ti_pada)}` : '-',
  rekanan: riwayatRekanan(p),
  eksekutor: p.eksekutor ?? '-',
  hasil: hasilAkhir(p),
  nota: p.nota_perbaikan?.nama ?? 'Tidak ada',
});

/** Rekap pemeliharaan menurut tanggal pengajuan, untuk kebutuhan SPIP. */
export const getRekapPemeliharaan = ({ dari, sampai } = {}) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_TI, PERAN.ADMIN_BMN);
    const data = getData();
    return data.pengajuans
      .filter((p) => {
        if (p.jenis_pengajuan !== JENIS.PEMELIHARAAN || !p.diajukan_pada) return false;
        const hari = toIsoDate(new Date(p.diajukan_pada));
        return (!dari || hari >= dari) && (!sampai || hari <= sampai);
      })
      .sort((a, b) => a.diajukan_pada.localeCompare(b.diajukan_pada))
      .map((p) => keBaris(lengkapiPengajuan(data, p)));
  });
