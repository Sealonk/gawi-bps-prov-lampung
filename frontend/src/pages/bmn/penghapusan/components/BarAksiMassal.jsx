import React from 'react';
import { Flag, Undo2, X } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Bar aksi massal Penampungan. Setiap tombol hanya menghitung barang yang sesuai aksinya,
 * jadi pilihan campuran Belum Diusulkan dan Diusulkan tetap dapat diproses.
 */
const BarAksiMassal = ({ jumlahSemua, semuaDipilih, onPilihSemua, dipilih, tandai, batalkan, proses, onTandai, onBatalkan, onKosongkan }) => (
  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-4 py-3">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-700 dark:text-gray-300">
      <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
        <input
          type="checkbox"
          className="size-4 accent-[var(--color-primary)]"
          checked={semuaDipilih}
          disabled={jumlahSemua === 0}
          ref={(el) => { if (el) el.indeterminate = dipilih > 0 && !semuaDipilih; }}
          onChange={onPilihSemua}
        />
        Tandai Semua ({jumlahSemua})
      </label>
      <span aria-live="polite">{dipilih} barang dipilih</span>
      {dipilih > 0 && <Button intent="cancel" leftIcon={<X size={16} />} onClick={onKosongkan}>Kosongkan</Button>}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Button intent="cancel" leftIcon={<Undo2 size={16} />} disabled={proses || batalkan === 0} onClick={onBatalkan}>Batalkan Usulan ({batalkan})</Button>
      <Button intent="submit" leftIcon={<Flag size={16} />} disabled={proses || tandai === 0} onClick={onTandai}>Tandai Diusulkan ({tandai})</Button>
    </div>
  </div>
);

export default BarAksiMassal;
