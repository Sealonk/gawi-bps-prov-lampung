import React, { useState } from 'react';
import { Ban, CheckCircle2, Clock, PackageCheck, Truck, Wrench, XCircle } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { POSISI } from '../../../../constants/bmnDemo';
import BelumBisaModal, { TundaModal } from './BelumBisaModal';
import PerbaikanSelesaiModal, { NotaPerbaikan } from './PerbaikanSelesaiModal';
import SelesaikanLangsungModal from './SelesaikanLangsungModal';
import SerahKembaliModal, { labelSerahKembali } from './SerahKembaliModal';
import TeruskanRekananModal from './TeruskanRekananModal';
import TidakBisaDiperbaikiModal from './TidakBisaDiperbaikiModal';
import TolakModal from './TolakModal';

/** Khusus barang yang dikerjakan rekanan: barang kembali ke Admin BMN sebelum diserahkan. */
const SELESAI = { key: 'selesai', label: 'Perbaikan Selesai', ikon: <CheckCircle2 size={18} />, intent: 'submit' };
const TIDAK_BISA = { key: 'tidak-bisa', label: 'Tidak Bisa Diperbaiki', ikon: <Wrench size={18} />, intent: 'cancel' };

const AKSI = {
  [POSISI.ADMIN_BMN]: [
    { key: 'rekanan', label: 'Teruskan ke Rekanan', ikon: <Truck size={18} />, intent: 'edit' },
    { key: 'langsung', label: 'Selesaikan Langsung', ikon: <CheckCircle2 size={18} />, intent: 'submit' },
    { key: 'tunda', label: 'Tunda', ikon: <Clock size={18} />, intent: 'cancel' },
    TIDAK_BISA,
    // TODO(konfirmasi tim BMN #3): apakah Ditolak diperlukan di semua alur
    { key: 'tolak', label: 'Tolak', ikon: <Ban size={18} />, intent: 'cancel', className: 'text-red-700 dark:text-red-300' },
  ],
  [POSISI.REKANAN]: [
    SELESAI,
    { key: 'belum-bisa', label: 'Belum Bisa Diperbaiki', ikon: <Clock size={18} />, intent: 'edit' },
    TIDAK_BISA,
  ],
  [POSISI.DITUNDA]: [
    { key: 'rekanan', label: 'Lanjutkan ke Rekanan', ikon: <Truck size={18} />, intent: 'submit' },
    { key: 'langsung', label: 'Tutup Tiket', ikon: <XCircle size={18} />, intent: 'cancel' },
    TIDAK_BISA,
  ],
  [POSISI.SERAH_KEMBALI]: [{ key: 'serah', ikon: <PackageCheck size={18} />, intent: 'submit' }],
};

const MODAL = {
  selesai: PerbaikanSelesaiModal,
  langsung: SelesaikanLangsungModal,
  tunda: TundaModal,
  rekanan: TeruskanRekananModal,
  'belum-bisa': BelumBisaModal,
  'tidak-bisa': TidakBisaDiperbaikiModal,
  serah: SerahKembaliModal,
  tolak: TolakModal,
};

/** Aksi perbaikan untuk Admin BMN sesuai posisi tiket. */
const PerbaikanAksi = ({ pengajuan }) => {
  const [modal, setModal] = useState(null);
  const tutup = () => setModal(null);
  const ModalAktif = MODAL[modal];

  return (
    <div className="flex flex-col gap-2">
      {pengajuan.posisi === POSISI.SERAH_KEMBALI && <div className="mb-2"><NotaPerbaikan pengajuan={pengajuan} /></div>}
      {(AKSI[pengajuan.posisi] ?? []).map((a) => (
        <Button key={a.key} intent={a.intent} className={a.className} leftIcon={a.ikon} onClick={() => setModal(a.key)}>
          {a.label ?? labelSerahKembali(pengajuan)}
        </Button>
      ))}
      {ModalAktif && <ModalAktif pengajuan={pengajuan} onClose={tutup} />}
    </div>
  );
};

export default PerbaikanAksi;
