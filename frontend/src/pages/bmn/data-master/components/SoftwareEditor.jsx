import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import FormField from '../../shared/FormField';
import { formatTanggalIndo } from '../../../../lib/dateUtils';

const LABEL = { lisensi: 'Lisensi menempel di perangkat', subscription: 'Software subscription' };
const KOSONG = { nama: '', jenis: 'lisensi', berlaku_sampai: '' };

/** Menambah atau menghapus software pada perangkat TIK. */
const SoftwareEditor = ({ software, onChange, error }) => {
  const [baru, setBaru] = useState(KOSONG);
  const langganan = baru.jenis === 'subscription';
  const lengkap = baru.nama.trim() && (!langganan || baru.berlaku_sampai);

  const tambah = () => {
    onChange([
      ...software.filter((s) => s.nama.toLowerCase() !== baru.nama.trim().toLowerCase()),
      {
        nama: baru.nama.trim(),
        jenis: baru.jenis,
        keterangan: langganan ? 'Akun langganan kantor' : 'Melekat di perangkat',
        berlaku_sampai: langganan ? baru.berlaku_sampai : null,
      },
    ]);
    setBaru(KOSONG);
  };

  return (
    <fieldset className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <legend className="px-2 text-sm font-semibold text-gray-900 dark:text-white">Software / Lisensi</legend>
      <ul className="space-y-2 mb-4">
        {software.map((s) => (
          <li key={s.nama} className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium text-gray-900 dark:text-white">{s.nama}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">
                {LABEL[s.jenis]}{s.berlaku_sampai && `, sampai ${formatTanggalIndo(s.berlaku_sampai)}`}
              </span>
            </span>
            <Button type="button" intent="delete" className="text-action-delete" aria-label={`Hapus ${s.nama}`} leftIcon={<Trash2 size={16} />} onClick={() => onChange(software.filter((x) => x !== s))} />
          </li>
        ))}
        {software.length === 0 && <li className="text-sm text-gray-500 dark:text-gray-400">Belum ada software.</li>}
      </ul>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Nama software" htmlFor="sw-nama">
          <Input id="sw-nama" value={baru.nama} onChange={(e) => setBaru({ ...baru, nama: e.target.value })} />
        </FormField>
        <FormField label="Jenis" htmlFor="sw-jenis">
          <Select id="sw-jenis" value={baru.jenis} onChange={(e) => setBaru({ ...baru, jenis: e.target.value })}>
            {Object.entries(LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        </FormField>
        {langganan && (
          <FormField label="Berlaku sampai" required htmlFor="sw-berlaku">
            <Input id="sw-berlaku" type="date" value={baru.berlaku_sampai} onChange={(e) => setBaru({ ...baru, berlaku_sampai: e.target.value })} />
          </FormField>
        )}
      </div>
      <Button type="button" intent="cancel" className="mt-3" leftIcon={<Plus size={16} />} disabled={!lengkap} onClick={tambah}>Tambah software</Button>
      {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{Array.isArray(error) ? error[0] : error}</p>}
    </fieldset>
  );
};

export default SoftwareEditor;
