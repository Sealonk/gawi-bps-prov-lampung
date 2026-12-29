import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { createBarangs, updateBarang } from '../../../../services/bmn/barangService';
import FormField from '../../shared/FormField';
import PilihSatker from '../../shared/PilihSatker';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';
import useNupBerikutnya from '../hooks/useNupBerikutnya';
import { galatPerField, galatSoftware } from '../utils/galatBarang';
import BarangFields, { FORM_AWAL, keDataBarang, periksaTipe } from './BarangFields';
import SoftwareEditor from './SoftwareEditor';

const isiAwal = (barang) =>
  barang ? Object.fromEntries(Object.keys(FORM_AWAL).map((k) => [k, barang[k] ?? FORM_AWAL[k]])) : FORM_AWAL;

/** Tambah satu barang atau ubah data master barang. */
const BarangFormModal = ({ barang, onClose }) => {
  const { profil } = useBmnPeran();
  const [form, setForm] = useState(() => isiAwal(barang));
  const [satker, setSatker] = useState(barang?.satuan_kerja_kode ?? profil.satker);
  const [errorTipe, setErrorTipe] = useState(null);
  const { jalankan, proses, errors } = useBmnAksi(
    (data) => (barang ? updateBarang(barang.id, data) : createBarangs([data], { satker })),
    { onSuccess: onClose }
  );
  const saranNup = useNupBerikutnya(barang ? '' : form.kode_barang, satker);
  const galat = galatPerField(errors);

  // Ruangan dan pemegang mengikuti satker
  const gantiSatker = (kode) => {
    setSatker(kode);
    setForm((lama) => ({ ...lama, ruangan_id: '', pegawai_nip_baru: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const masalah = periksaTipe(form);
    setErrorTipe(masalah);
    if (!masalah) jalankan(keDataBarang(form));
  };

  return (
    <Modal isOpen onClose={onClose} title={barang ? 'Ubah Data Barang' : 'Tambah Barang'}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {!barang && <PilihSatker value={satker} onChange={gantiSatker} error={galat.satuan_kerja_kode} />}
        <BarangFields
          form={form}
          setForm={setForm}
          satker={satker}
          barang={barang}
          errors={{ ...galat, jenis_bmn: form.jenis_bmn ? galat.jenis_bmn : errorTipe }}
        />
        <FormField label="NUP" required htmlFor="barang-nup" error={galat.nup} hint={!barang && saranNup ? `NUP berikutnya yang kosong: ${saranNup}` : undefined}>
          <Input id="barang-nup" type="number" min="1" step="1" required disabled={Boolean(barang)} value={form.nup} onChange={(e) => { const nup = e.target.value; setForm((lama) => ({ ...lama, nup })); }} />
        </FormField>
        {form.kategori === 'tik' && (
          <SoftwareEditor software={form.software || []} onChange={(software) => setForm((lama) => ({ ...lama, software }))} error={galatSoftware(galat)} />
        )}
        {barang && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Pemegang diganti lewat layanan Penyerahan / Pindah Kepemilikan agar tercatat di histori.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Save size={16} />} disabled={proses}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
};

export default BarangFormModal;
