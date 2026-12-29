import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { toIsoDate } from '../../../../lib/dateUtils';
import { getKandidatSk, simpanSk } from '../../../../services/bmn/penghapusanService';
import BerkasUpload from '../../shared/BerkasUpload';
import FormField from '../../shared/FormField';
import { useBmnAksi, useBmnQuery } from '../../shared/hooks/useBmn';

const PilihBarang = ({ kandidat, memuat, ids, onChange }) => {
  const semua = kandidat.length > 0 && kandidat.every((b) => ids.includes(b.id));
  const toggle = (id) => onChange(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-gray-700 dark:text-gray-300">Barang Diusulkan <span className="text-red-500">*</span></legend>
      <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700 text-sm">
        {kandidat.length > 0 && (
          <label className="flex items-center gap-3 px-4 py-2.5 bg-gray-50 dark:bg-gray-900/50 font-medium text-gray-800 dark:text-gray-200 cursor-pointer">
            <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={semua} onChange={() => onChange(semua ? [] : kandidat.map((b) => b.id))} />
            Pilih semua ({ids.length} dari {kandidat.length} dipilih)
          </label>
        )}
        {kandidat.map((b) => (
          <label key={b.id} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer">
            <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={ids.includes(b.id)} onChange={() => toggle(b.id)} />
            <span>
              <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</span>
            </span>
          </label>
        ))}
        {kandidat.length === 0 && <p className="px-4 py-6 text-center text-gray-500 dark:text-gray-400">{memuat ? 'Memuat data...' : 'Belum ada barang Diusulkan. Tandai dulu di halaman Penampungan / Usulan.'}</p>}
      </div>
    </fieldset>
  );
};

/** Membuat atau mengubah draft SK penghapusan kolektif. */
const SkFormModal = ({ sk, onClose }) => {
  const [form, setForm] = useState(() => ({
    nomor_sk: sk.nomor_sk ?? '',
    tanggal_sk: sk.tanggal_sk ?? '',
    dokumen: sk.dokumen ?? null,
    barang_ids: sk.barang_ids ?? [],
  }));
  const { data: kandidat = [], isPending } = useBmnQuery(['kandidat-sk', sk.id ?? null], () => getKandidatSk(sk.id), { placeholderData: undefined });
  const { jalankan, proses, errors } = useBmnAksi((data) => simpanSk(sk.id, data), { onSuccess: onClose });
  const ubah = (ubahan) => setForm((lama) => ({ ...lama, ...ubahan }));

  return (
    <Modal isOpen onClose={onClose} title={sk.id ? 'Ubah SK Penghapusan' : 'Buat SK Penghapusan'} size="md">
      <form onSubmit={(e) => { e.preventDefault(); jalankan(form); }} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nomor SK" required htmlFor="sk-nomor" error={errors.nomor_sk}>
            <Input id="sk-nomor" required value={form.nomor_sk} onChange={(e) => ubah({ nomor_sk: e.target.value })} />
          </FormField>
          <FormField label="Tanggal SK" required htmlFor="sk-tanggal" error={errors.tanggal_sk}>
            <Input id="sk-tanggal" type="date" required max={toIsoDate()} value={form.tanggal_sk} onChange={(e) => ubah({ tanggal_sk: e.target.value })} />
          </FormField>
        </div>
        <PilihBarang kandidat={kandidat} memuat={isPending} ids={form.barang_ids} onChange={(barang_ids) => ubah({ barang_ids })} />
        <BerkasUpload label="Dokumen SK (opsional)" jenis="dokumen" value={form.dokumen} onChange={(dokumen) => ubah({ dokumen })} />
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Save size={16} />} disabled={proses || form.barang_ids.length === 0}>Simpan Draft</Button>
        </div>
      </form>
    </Modal>
  );
};

export default SkFormModal;
