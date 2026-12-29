import { LABEL_HASIL, LABEL_POSISI, POSISI } from '../../constants/bmn';
import { tanggalJam, tanggalSetempat } from '../../pages/bmn/shared/utils/waktu';
import { ambil } from './bmnApi';

const tanggal = (iso) => (iso ? tanggalSetempat(iso) : '-');

const hasilAkhir = (p) => {
  if (p.status === 'ditolak') return `Ditolak: ${p.catatan_admin ?? '-'}`;
  if (p.posisi !== POSISI.SELESAI) return `Berjalan: ${LABEL_POSISI[p.posisi]}`;
  return LABEL_HASIL[p.hasil] ?? 'Selesai';
};

const teksRekanan = (r, i) => {
  const masa = `${tanggal(r.mulai)} - ${r.selesai ? tanggal(r.selesai) : 'sekarang'}`;
  return `${i + 1}. ${r.nama} (${masa})${r.hasil ? `: ${r.hasil}` : ''}${r.alasan ? `, ${r.alasan}` : ''}`;
};

const statusFoto = (p) => {
  const ada = [p.ada_foto_barang && 'foto barang', p.ada_foto_nup && 'foto NUP'].filter(Boolean);
  if (ada.length === 2) return 'Lengkap (barang dan NUP)';
  return ada.length === 1 ? `Hanya ${ada[0]}` : 'Tidak ada';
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
  barang: p.barang ? `${p.nama_barang}\n${p.barang.kode_barang}.${p.barang.nup}` : p.nama_barang,
  keluhan: p.keperluan,
  foto: statusFoto(p),
  rekomendasi: p.rekomendasi_tim_ti ?? (p.kategori === 'tik' ? 'Belum diisi' : 'Tidak perlu (Non-TIK)'),
  penulis_rekomendasi: p.rekomendasi_ti_oleh ? `${p.rekomendasi_ti_oleh}, ${tanggalJam(p.rekomendasi_ti_pada)}` : '-',
  rekanan: p.riwayat_rekanan.map(teksRekanan).join('\n') || '-',
  eksekutor: p.eksekutor ?? '-',
  hasil: hasilAkhir(p),
  nota: p.nama_nota ?? 'Tidak ada',
});

/** Rekap pemeliharaan menurut tanggal pengajuan, untuk kebutuhan SPIP. */
export const getRekapPemeliharaan = async ({ dari, sampai } = {}) => {
  const res = await ambil('/tindak-lanjut/rekap-pemeliharaan', { dari: dari || undefined, sampai: sampai || undefined });
  return { ...res, data: res.data.map(keBaris) };
};
