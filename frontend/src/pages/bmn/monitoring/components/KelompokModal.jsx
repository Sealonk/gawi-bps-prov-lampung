import React from 'react';
import { Eye } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { KondisiBadge, PosisiBadge, SlaBadge } from '../../shared/BmnStatusBadge';

/** Daftar barang milik satu orang atau di satu ruangan. */
const KelompokModal = ({ grup, onClose, onDetail }) => (
  <Modal isOpen onClose={onClose} title={`${grup.nama} (${grup.total} barang)`}>
    <ul className="divide-y divide-gray-100 dark:divide-gray-700">
      {grup.barangs.map((b) => (
        <li key={b.id} className={`flex flex-wrap items-center justify-between gap-3 px-3 py-3 rounded-lg ${b.tiket_aktif?.sla.lewat ? 'bg-red-50 dark:bg-red-950/40' : ''}`}>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white">{b.nama_barang}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">NUP {b.nup}, {b.nama_pengguna ?? 'Belum Ditetapkan'}, {b.lokasi_ruangan ?? 'lokasi belum diisi'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {b.tiket_aktif && <PosisiBadge posisi={b.tiket_aktif.posisi} />}
            {b.tiket_aktif?.sla.lewat && <SlaBadge sla={b.tiket_aktif.sla} />}
            <KondisiBadge kondisi={b.kondisi} />
            <Button intent="cancel" leftIcon={<Eye size={16} />} onClick={() => onDetail(b)}>Detail</Button>
          </div>
        </li>
      ))}
    </ul>
  </Modal>
);

export default KelompokModal;
