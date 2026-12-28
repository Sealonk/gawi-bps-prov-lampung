import React from 'react';
import Select from '../../../../components/ui/Select';
import { KONDISI_KEMBALI } from '../../../../constants/bmnDemo';
import { getPinjamanAktif } from '../../../../services/bmn/pengajuanService';
import { formatTanggalIndo } from '../../../../lib/dateUtils';
import { useBmnQuery } from '../../shared/hooks/useBmn';

/** Memilih barang dari pinjaman aktif pemohon dan mencatat kondisi fisiknya. */
const PengembalianSection = ({ form, ubah, errors }) => {
  const nip = form.pemohon_nip_baru;
  const { data: pinjaman = [], isPending } = useBmnQuery(['pinjaman-aktif', nip], () => getPinjamanAktif(nip), { placeholderData: undefined });
  const ids = form.daftar_barang_ids;
  const kondisi = form.kondisi_kembali ?? {};
  const pesan = errors.daftar_barang_ids ?? errors.kondisi_kembali;

  const toggle = (id) => {
    if (!ids.includes(id)) {
      ubah({ daftar_barang_ids: [...ids, id] });
      return;
    }
    const { [id]: _DIHAPUS, ...sisa } = kondisi;
    ubah({ daftar_barang_ids: ids.filter((x) => x !== id), kondisi_kembali: sisa });
  };

  if (isPending) return <p className="text-sm text-gray-500">Memuat pinjaman aktif...</p>;
  if (pinjaman.length === 0) {
    return (
      <p className="rounded-xl bg-gray-50 dark:bg-gray-900/50 px-4 py-8 text-center text-sm text-gray-600 dark:text-gray-300">
        {form.pemohon_nama} tidak sedang meminjam barang.
      </p>
    );
  }

  return (
    <div>
      <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">Centang barang yang dikembalikan, lalu pilih kondisi fisiknya.</p>
      <ul className="divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700">
        {pinjaman.map((b) => {
          const dipilih = ids.includes(b.id);
          return (
            <li key={b.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-start gap-3 text-sm cursor-pointer">
                <input type="checkbox" checked={dipilih} onChange={() => toggle(b.id)} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
                <span>
                  <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}, NUP {b.nup}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">Dipinjam sejak {formatTanggalIndo(b.dipinjam_sejak)} ({b.nomor_pinjaman})</span>
                </span>
              </label>
              {dipilih && (
                <div className="w-full sm:w-56">
                  <Select aria-label={`Kondisi ${b.nama_barang} saat kembali`} value={kondisi[b.id] ?? ''} onChange={(e) => ubah({ kondisi_kembali: { ...kondisi, [b.id]: e.target.value } })}>
                    <option value="">Pilih kondisi fisik</option>
                    {KONDISI_KEMBALI.map((k) => <option key={k}>{k}</option>)}
                  </Select>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {pesan && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{pesan}</p>}
    </div>
  );
};

export default PengembalianSection;
