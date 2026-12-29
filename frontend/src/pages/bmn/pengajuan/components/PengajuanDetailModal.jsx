import React, { useState } from 'react';
import { FileText, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { pesanGalat } from '../../../../services/bmn/bmnApi';
import { getPengajuan } from '../../../../services/bmn/pengajuanService';
import BastPreviewModal, { punyaBast } from '../../shared/BastPreviewModal';
import { PengajuanInfo } from '../../shared/PengajuanRingkas';
import PosisiTimeline from '../../shared/PosisiTimeline';
import { useBmnQuery } from '../../shared/hooks/useBmn';

const PengajuanDetailModal = ({ id, onClose }) => {
  const { data: p, error } = useBmnQuery(['pengajuan', String(id)], () => getPengajuan(id), { placeholderData: undefined });
  const [bast, setBast] = useState(false);

  if (bast && p) return <BastPreviewModal pengajuan={p} onClose={() => setBast(false)} />;

  return (
    <Modal isOpen onClose={onClose} title="Detail Pengajuan BMN">
      {!p && <p className="py-10 text-center text-sm text-gray-500">{error ? pesanGalat(error, 'Pengajuan gagal dimuat. Silakan coba lagi.') : 'Memuat data...'}</p>}
      {p && (
        <div className="space-y-6">
          <PengajuanInfo pengajuan={p} />
          <section>
            <h4 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">Perjalanan pengajuan</h4>
            <PosisiTimeline riwayat={p.riwayat_posisi} />
          </section>
          <div className="flex justify-end gap-2">
            {punyaBast(p) && <Button intent="submit" leftIcon={<FileText size={16} />} onClick={() => setBast(true)}>Pratinjau BAST</Button>}
            <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default PengajuanDetailModal;
