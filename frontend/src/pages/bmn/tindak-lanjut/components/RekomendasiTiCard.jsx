import React from 'react';
import { Clock, SendHorizontal, UserCheck } from 'lucide-react';
import { POSISI } from '../../../../constants/bmnDemo';
import { Badge } from '../../shared/BmnStatusBadge';
import { tanggalJam } from '../../shared/utils/waktu';

/** Jejak audit rekomendasi Tim TI: isi, pengisi, waktu, dan ke mana pengajuan diteruskan. */
const RekomendasiTiCard = ({ pengajuan: p }) => {
  const terisi = Boolean(p.rekomendasi_tim_ti);
  return (
    <section aria-label="Rekomendasi Tim TI" className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Rekomendasi Tim TI</h3>
        {terisi
          ? <Badge warna="hijau" icon={<SendHorizontal size={12} />}>Diteruskan ke Admin BMN</Badge>
          : <Badge warna="kuning" icon={<Clock size={12} />}>{p.posisi === POSISI.ADMIN_TI ? 'Menunggu Admin TI' : 'Belum diisi'}</Badge>}
      </div>
      {terisi && (
        <>
          <p className="mt-2 text-sm text-gray-900 dark:text-gray-100">{p.rekomendasi_tim_ti}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-700 dark:text-gray-300">
            <span className="inline-flex items-center gap-1.5"><UserCheck size={14} /> Diisi {p.rekomendasi_ti_oleh}, Admin TI</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={14} /> {tanggalJam(p.rekomendasi_ti_pada)}</span>
          </p>
        </>
      )}
    </section>
  );
};

export default RekomendasiTiCard;
