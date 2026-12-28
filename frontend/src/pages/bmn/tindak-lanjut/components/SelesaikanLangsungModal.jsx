import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PENYELESAIAN, POSISI } from '../../../../constants/bmnDemo';
import { kondisiPenyelesaian, selesaikanLangsung } from '../../../../services/bmn/perbaikanService';
import BerkasUpload from '../../shared/BerkasUpload';
import { KondisiBadge } from '../../shared/BmnStatusBadge';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

/** Admin BMN menutup tiket sendiri. Kondisi akhir wajib dipilih, tidak otomatis menjadi Baik. */
const SelesaikanLangsungModal = ({ pengajuan: p, onClose }) => {
  const [hasil, setHasil] = useState(null);
  const [nota, setNota] = useState(null);
  const { jalankan, proses } = useBmnAksi((catatan) => selesaikanLangsung(p.id, { hasil, catatan, nota }), { onSuccess: onClose });
  const ditunda = p.posisi === POSISI.DITUNDA;

  return (
    <CatatanModal
      title={ditunda ? 'Tutup Tiket' : 'Selesaikan Langsung'}
      label="Catatan"
      wajib
      tombol="Selesaikan Tiket"
      icon={<CheckCircle2 size={16} />}
      proses={proses}
      valid={Boolean(hasil)}
      onKirim={jalankan}
      onClose={onClose}
    >
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Kondisi akhir barang <span className="text-red-500">*</span></legend>
        <div className="space-y-2">
          {PENYELESAIAN.map(({ value, label }) => (
            <label
              key={value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                hasil === value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-gray-200 dark:border-gray-700 hover:border-primary'
              }`}
            >
              <input type="radio" name="hasil" value={value} checked={hasil === value} onChange={() => setHasil(value)} className="mt-1 size-4 accent-[var(--color-primary)]" />
              <span className="space-y-1.5">
                <span className="block text-sm font-medium text-gray-900 dark:text-white">{label}</span>
                <KondisiBadge kondisi={kondisiPenyelesaian(p, value)} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <BerkasUpload label="Nota perbaikan (opsional)" jenis="dokumen" value={nota} onChange={setNota} />
    </CatatanModal>
  );
};

export default SelesaikanLangsungModal;
