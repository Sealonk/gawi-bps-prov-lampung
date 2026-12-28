import React, { useState } from 'react';
import { Clock, Truck } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import { KONDISI_BARANG, POSISI } from '../../../../constants/bmnDemo';
import { kondisiTanpaPerbaikan, tundaPerbaikan } from '../../../../services/bmn/perbaikanService';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';
import TeruskanRekananModal from './TeruskanRekananModal';

/** Menunda perbaikan. Dari posisi rekanan, tiket boleh langsung ditutup tanpa menunggu. */
export const TundaModal = ({ pengajuan: p, onClose }) => {
  const [akhiri, setAkhiri] = useState(false);
  const { jalankan, proses } = useBmnAksi((alasan) => tundaPerbaikan(p.id, { alasan, tutup: akhiri }), { onSuccess: onClose });
  return (
    <CatatanModal title="Tunda Perbaikan" label="Alasan" wajib tombol={akhiri ? 'Tutup Tiket' : 'Tunda'} icon={<Clock size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">
        Pakai bila anggaran, rekanan, atau suku cadang belum tersedia. Kondisi barang menjadi{' '}
        <strong>{kondisiTanpaPerbaikan(p.kondisi_awal, KONDISI_BARANG.TIDAK_BISA)}</strong> dan barang tidak dapat dipinjam.
      </p>
      {p.posisi === POSISI.REKANAN && (
        <label className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
          <input type="checkbox" checked={akhiri} onChange={(e) => setAkhiri(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
          <span>Tutup tiket sekarang. Perbaikan berikutnya lewat pengajuan baru.</span>
        </label>
      )}
    </CatatanModal>
  );
};

const Pilihan = ({ ikon, judul, keterangan, onClick }) => (
  <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-xl border border-gray-200 dark:border-gray-700 p-4 text-left transition-colors hover:border-primary hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer">
    <span className="text-primary">{ikon}</span>
    <span>
      <span className="block text-sm font-semibold text-gray-900 dark:text-white">{judul}</span>
      <span className="block text-sm text-gray-600 dark:text-gray-300">{keterangan}</span>
    </span>
  </button>
);

/** Rekanan belum bisa memperbaiki, tetapi barang bukan Rusak Berat. */
const BelumBisaModal = ({ pengajuan, onClose }) => {
  const [pilihan, setPilihan] = useState(null);
  if (pilihan === 'ganti') return <TeruskanRekananModal ganti pengajuan={pengajuan} onClose={onClose} />;
  if (pilihan === 'tunda') return <TundaModal pengajuan={pengajuan} onClose={onClose} />;
  return (
    <Modal isOpen onClose={onClose} title="Belum Bisa Diperbaiki" size="md">
      <div className="space-y-3">
        <Pilihan ikon={<Truck size={22} />} judul="Ganti Rekanan" keterangan="Langsung pindahkan ke rekanan lain." onClick={() => setPilihan('ganti')} />
        <Pilihan ikon={<Clock size={22} />} judul="Tunda / Menunggu" keterangan="Belum ada dana, teknisi, atau suku cadang." onClick={() => setPilihan('tunda')} />
      </div>
    </Modal>
  );
};

export default BelumBisaModal;
