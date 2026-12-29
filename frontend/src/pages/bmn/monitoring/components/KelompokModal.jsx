import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Pagination from '../../../../components/ui/Pagination';
import { getBarangs } from '../../../../services/bmn/barangService';
import { KondisiBadge, PosisiBadge, SlaBadge } from '../../shared/BmnStatusBadge';
import { useBmnQuery } from '../../shared/hooks/useBmn';

const PER_HALAMAN = 20;

/** Daftar barang milik satu orang atau di satu ruangan, sesuai filter yang sedang aktif di Monitoring. */
const KelompokModal = ({ grup, kelompok, filter, onClose, onDetail }) => {
  const [page, setPage] = useState(1);
  const params = { ...filter, kelompok, kunci: grup.kunci, page, per_page: PER_HALAMAN };
  const { data, isPending, error } = useBmnQuery(['barang', params], () => getBarangs(params), { placeholderData: (lama) => (page > 1 ? lama : undefined) });

  return (
    <Modal isOpen onClose={onClose} title={`${grup.nama} (${grup.total} barang)`}>
      {(isPending || error) && (
        <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">{error ? 'Daftar barang gagal dimuat. Silakan coba lagi.' : 'Memuat data...'}</p>
      )}
      <ul className="divide-y divide-gray-100 dark:divide-gray-700">
        {data?.data.map((b) => (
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
      {data?.last_page > 1 && (
        <Pagination currentPage={data.current_page} totalPages={data.last_page} totalItems={data.total} itemsPerPage={data.per_page} onPageChange={setPage} />
      )}
    </Modal>
  );
};

export default KelompokModal;
