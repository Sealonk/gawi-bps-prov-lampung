import React, { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { JENIS, JENIS_BERBAST } from '../../../constants/bmn';
import { formatTanggalIndo } from '../../../lib/dateUtils';
import { showAlert } from '../../../lib/sweetalert';
import { pesanGalat } from '../../../services/bmn/bmnApi';
import { unduhBast } from '../../../services/bmn/pengajuanService';
import PrintArea from './PrintArea';

const KALIMAT = {
  [JENIS.PEMINJAMAN]: 'untuk dipakai sementara dan dikembalikan dalam kondisi baik',
  [JENIS.PENGEMBALIAN]: 'sebagai pengembalian barang pinjaman',
  [JENIS.PENYERAHAN]: 'untuk dipakai secara tetap',
};

/** BAST tersedia setelah pengajuan serah terima disetujui. */
export const punyaBast = (p) => JENIS_BERBAST.includes(p.jenis_pengajuan) && Boolean(p.bast_nomor);

const susunPihak = (p) => {
  // Pengelola BMN adalah admin yang menyetujui pengajuan
  const admin = { nama: p.disetujui_oleh ?? '-', nip: p.disetujui_nip, jabatan: 'Pengelola BMN' };
  const pemohon = { nama: p.pemohon_nama, nip: p.pemohon_nip_baru, jabatan: 'Pegawai' };
  if (p.jenis_pengajuan === JENIS.PENGEMBALIAN) return [pemohon, admin];
  if (p.jenis_pengajuan === JENIS.PENYERAHAN) {
    return [admin, { nama: p.target_pemegang_nama, nip: p.target_pemegang_nip, jabatan: 'Pegawai' }];
  }
  return [admin, pemohon];
};

const Pihak = ({ urutan, pihak }) => (
  <p style={{ margin: '6px 0' }}>
    <strong>{urutan}:</strong> {pihak.nama}, NIP {pihak.nip || '-'}, {pihak.jabatan}.
  </p>
);

const SEL = { border: '1px solid #333', padding: '6px 8px', textAlign: 'left' };

// Dokumen memakai gaya inline agar hasil cetak tidak terpengaruh tema gelap aplikasi
const Dokumen = ({ pengajuan: p }) => {
  const [pertama, kedua] = susunPihak(p);
  return (
    <article style={{ background: '#fff', color: '#111', fontFamily: 'Georgia, serif', fontSize: 14, lineHeight: 1.6 }}>
      <h2 style={{ textAlign: 'center', fontSize: 18, fontWeight: 700, margin: 0 }}>BERITA ACARA SERAH TERIMA</h2>
      <p style={{ textAlign: 'center', margin: '2px 0 20px' }}>Nomor: {p.bast_nomor}</p>
      <p>
        Pada tanggal {formatTanggalIndo(p.bast_tanggal ?? p.disetujui_pada ?? p.riwayat_posisi.at(-1)?.pada, { day: 'numeric', month: 'long', year: 'numeric' })},
        kami yang bertanda tangan di bawah ini:
      </p>
      <Pihak urutan="Pihak Pertama" pihak={pertama} />
      <Pihak urutan="Pihak Kedua" pihak={kedua} />
      <p style={{ marginTop: 10 }}>
        Pihak Pertama menyerahkan kepada Pihak Kedua barang berikut {KALIMAT[p.jenis_pengajuan]}:
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse', margin: '10px 0', fontSize: 13 }}>
        <thead>
          <tr>{['No', 'Nama Barang', 'Kode Barang', 'NUP', 'Kondisi'].map((h) => <th key={h} style={SEL}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {p.barangs.map((b, i) => (
            <tr key={b.id}>
              <td style={SEL}>{i + 1}</td>
              <td style={SEL}>{b.nama_barang}</td>
              <td style={SEL}>{b.kode_barang}</td>
              <td style={SEL}>{b.nup}</td>
              <td style={SEL}>{p.kondisi_kembali?.[b.id] ?? p.kondisi_serah?.[b.id] ?? b.kondisi}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Keperluan: {p.keperluan || '-'}</p>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, textAlign: 'center' }}>
        {[['Pihak Pertama', pertama], ['Pihak Kedua', kedua]].map(([label, pihak]) => (
          <div key={label} style={{ width: '40%' }}>
            <p>{label}</p>
            <p style={{ marginTop: 64, textDecoration: 'underline', fontWeight: 700 }}>{pihak.nama}</p>
            <p>NIP {pihak.nip || '-'}</p>
          </div>
        ))}
      </div>
    </article>
  );
};

const BastPreviewModal = ({ pengajuan, onClose }) => {
  const [proses, setProses] = useState(false);
  if (!pengajuan) return null;

  const handleUnduh = async () => {
    setProses(true);
    try {
      await unduhBast(pengajuan);
    } catch (err) {
      showAlert.error(pesanGalat(err, 'PDF BAST gagal diunduh. Silakan coba lagi.'));
    } finally {
      setProses(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Pratinjau BAST">
      <div className="rounded-lg border border-gray-200 dark:border-gray-600 bg-white p-6 sm:p-10 overflow-x-auto">
        <Dokumen pengajuan={pengajuan} />
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
        <Button intent="view" leftIcon={<Download size={16} />} disabled={proses} onClick={handleUnduh}>Unduh PDF</Button>
        <Button intent="submit" leftIcon={<Printer size={16} />} onClick={() => window.print()}>Cetak</Button>
      </div>
      <PrintArea><Dokumen pengajuan={pengajuan} /></PrintArea>
    </Modal>
  );
};

export default BastPreviewModal;
