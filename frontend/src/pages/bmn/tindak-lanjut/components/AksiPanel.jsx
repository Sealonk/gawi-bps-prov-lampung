import React, { useState } from 'react';
import { Ban, CheckCircle2, Truck, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { JENIS, PERAN, POSISI } from '../../../../constants/bmnDemo';
import { useBmnPeran } from '../../shared/hooks/useBmn';
import RekomendasiForm from './RekomendasiForm';
import TeruskanRekananModal from './TeruskanRekananModal';
import SetujuiModal from './SetujuiModal';
import TidakBisaDiperbaikiModal from './TidakBisaDiperbaikiModal';
import TolakModal from './TolakModal';

const LABEL_SETUJU = {
  [JENIS.PEMELIHARAAN]: 'Perbaikan Selesai',
  [JENIS.PEMINJAMAN]: 'Setujui dan Serahkan',
  [JENIS.PENGEMBALIAN]: 'Terima Barang',
  [JENIS.PENYERAHAN]: 'Setujui Penyerahan',
  [JENIS.PENGADAAN]: 'Terima Usulan',
};

const Pesan = ({ children }) => <p className="text-sm text-gray-600 dark:text-gray-300">{children}</p>;

/** Pesan bila tidak ada aksi untuk peran aktif, atau null bila ada aksi. */
const pesanTanpaAksi = (p, peran) => {
  if (p.posisi === POSISI.SELESAI) return p.status === 'ditolak' ? 'Pengajuan ini ditolak.' : 'Pengajuan ini sudah selesai.';
  if (p.posisi === POSISI.DRAFT) return 'Pengajuan belum dikirim pemohon.';
  if (p.posisi === POSISI.DIPINJAM) return `Barang sedang dipinjam ${p.pemohon_nama}. Pengajuan selesai setelah barang dikembalikan lewat layanan Pengembalian.`;
  if (p.posisi === POSISI.ADMIN_TI && peran !== PERAN.ADMIN_TI) return 'Menunggu rekomendasi dari Admin TI.';
  if (p.posisi !== POSISI.ADMIN_TI && peran !== PERAN.ADMIN_BMN) return 'Menunggu tindak lanjut Admin BMN.';
  return null;
};

/** Aksi yang tersedia sesuai posisi pengajuan dan peran simulasi. */
const AksiPanel = ({ pengajuan: p }) => {
  const { peran } = useBmnPeran();
  const [modal, setModal] = useState(null);
  const tutup = () => setModal(null);
  const perbaikan = p.jenis_pengajuan === JENIS.PEMELIHARAAN;
  const pesan = pesanTanpaAksi(p, peran);

  if (pesan) {
    return (
      <div className="space-y-3">
        <Pesan>{pesan}</Pesan>
        {p.hasil === 'tidak_bisa_diperbaiki' && (
          <Pesan>
            Barang berstatus Rusak Berat dan belum dihapuskan.{' '}
            {peran === PERAN.ADMIN_BMN && <Link to="/bmn/penghapusan" className="font-medium text-primary hover:underline">Buka Penghapusan / Pemusnahan</Link>}
          </Pesan>
        )}
      </div>
    );
  }
  if (p.posisi === POSISI.ADMIN_TI) return <RekomendasiForm pengajuan={p} />;

  return (
    <div className="flex flex-col gap-2">
      <Button intent="submit" leftIcon={<CheckCircle2 size={18} />} onClick={() => setModal('setujui')}>{LABEL_SETUJU[p.jenis_pengajuan]}</Button>
      {perbaikan && p.posisi === POSISI.ADMIN_BMN && (
        <Button intent="edit" leftIcon={<Truck size={18} />} onClick={() => setModal('rekanan')}>Teruskan ke Rekanan</Button>
      )}
      {perbaikan && (
        <Button intent="cancel" leftIcon={<Wrench size={18} />} onClick={() => setModal('tidak-bisa')}>Tidak Bisa Diperbaiki</Button>
      )}
      {/* TODO(konfirmasi tim BMN #3): apakah Ditolak diperlukan di semua alur */}
      {p.posisi === POSISI.ADMIN_BMN && (
        <Button intent="cancel" className="text-red-700 dark:text-red-300" leftIcon={<Ban size={18} />} onClick={() => setModal('tolak')}>Tolak</Button>
      )}

      {modal === 'setujui' && <SetujuiModal pengajuan={p} label={LABEL_SETUJU[p.jenis_pengajuan]} onClose={tutup} />}
      {modal === 'rekanan' && <TeruskanRekananModal pengajuan={p} onClose={tutup} />}
      {modal === 'tidak-bisa' && <TidakBisaDiperbaikiModal pengajuan={p} onClose={tutup} />}
      {modal === 'tolak' && <TolakModal pengajuan={p} onClose={tutup} />}
    </div>
  );
};

export default AksiPanel;
