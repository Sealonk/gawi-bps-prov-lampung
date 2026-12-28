import React, { useState } from 'react';
import { ArrowRight, Ban, Check } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Card from '../../../../components/ui/Card';
import { formatTanggalIndo } from '../../../../lib/dateUtils';
import { getPerpindahanMenunggu, setujuiPerpindahan, tolakPerpindahan } from '../../../../services/bmn/perpindahanService';
import { useBmnAksi, useBmnQuery } from '../../shared/hooks/useBmn';
import CatatanModal from '../../tindak-lanjut/components/CatatanModal';

const TolakPerpindahanModal = ({ laporan, onClose }) => {
  const { jalankan, proses } = useBmnAksi((alasan) => tolakPerpindahan(laporan.id, alasan), { onSuccess: onClose });
  return (
    <CatatanModal title="Tolak Perpindahan" label="Alasan penolakan" wajib tombol="Tolak" intent="delete" icon={<Ban size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">Lokasi barang tidak berubah. {laporan.pelapor_nama} akan melihat alasan ini.</p>
    </CatatanModal>
  );
};

/** Daftar laporan Barang Berpindah yang menunggu keputusan Admin BMN. */
const PersetujuanPerpindahanPanel = ({ sorotId }) => {
  const { data: menunggu = [] } = useBmnQuery(['perpindahan-menunggu'], getPerpindahanMenunggu, { placeholderData: undefined });
  const [ditolak, setDitolak] = useState(null);
  const { jalankan: setujui, proses } = useBmnAksi(setujuiPerpindahan);

  if (menunggu.length === 0) {
    return sorotId ? <p className="mb-5 text-sm text-gray-600 dark:text-gray-300">Laporan perpindahan ini sudah diputuskan.</p> : null;
  }

  return (
    <Card className="mb-5">
      <h2 className="text-base font-semibold text-gray-900 dark:text-white">Barang Berpindah, menunggu persetujuan ({menunggu.length})</h2>
      <ul className="mt-3 divide-y divide-gray-100 dark:divide-gray-700">
        {menunggu.map((p) => (
          <li key={p.id} className={`flex flex-wrap items-center justify-between gap-3 px-3 py-3 rounded-lg ${String(p.id) === sorotId ? 'bg-primary/10' : ''}`}>
            <div className="min-w-0 text-sm">
              <p className="font-medium text-gray-900 dark:text-white">{p.barang?.nama_barang}, NUP {p.barang?.nup}</p>
              <p className="flex flex-wrap items-center gap-1.5 text-gray-700 dark:text-gray-200">
                {p.asal ?? 'Lokasi belum diisi'} <ArrowRight size={14} aria-label="ke" /> <strong>{p.tujuan}</strong>
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {p.pelapor_nama}, {formatTanggalIndo(p.dilaporkan_pada)}{p.catatan && `. ${p.catatan}`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button intent="cancel" className="text-red-700 dark:text-red-300" leftIcon={<Ban size={16} />} onClick={() => setDitolak(p)}>Tolak</Button>
              <Button intent="submit" leftIcon={<Check size={16} />} disabled={proses} onClick={() => setujui(p.id)}>Setujui</Button>
            </div>
          </li>
        ))}
      </ul>
      {ditolak && <TolakPerpindahanModal laporan={ditolak} onClose={() => setDitolak(null)} />}
    </Card>
  );
};

export default PersetujuanPerpindahanPanel;
