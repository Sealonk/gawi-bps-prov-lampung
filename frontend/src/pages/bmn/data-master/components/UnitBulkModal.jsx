import React, { useState } from 'react';
import { Layers, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { createBarangs } from '../../../../services/bmn/barangService';
import FormField from '../../shared/FormField';
import PilihSatker from '../../shared/PilihSatker';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';
import useNupBerikutnya, { kodeBarangValid } from '../hooks/useNupBerikutnya';
import { galatPerField } from '../utils/galatBarang';
import BarangFields, { FORM_AWAL, keDataBarang, periksaTipe } from './BarangFields';

const MAKS_UNIT = 100;
const CONTOH_TAMPIL = 12;

const isiDariUsulan = (u) => ({ ...FORM_AWAL, nama_barang: u.nama_barang ?? '', kategori: u.kategori ?? 'tik', spesifikasi: u.merk_tipe ?? '' });

/**
 * Menambah beberapa unit sejenis dengan NUP berurutan otomatis.
 *
 * @param {Object} [usulan] - Usulan pengadaan yang barangnya sudah datang; form terisi dari usulan
 */
const UnitBulkModal = ({ usulan, onClose }) => {
  const { profil } = useBmnPeran();
  const [form, setForm] = useState(() => (usulan ? isiDariUsulan(usulan) : FORM_AWAL));
  const [satker, setSatker] = useState(usulan?.satuan_kerja_kode ?? profil.satker);
  const [jumlah, setJumlah] = useState(String(Math.min(usulan?.jumlah ?? 5, MAKS_UNIT)));
  const [errorTipe, setErrorTipe] = useState(null);
  const { jalankan, proses, errors } = useBmnAksi((daftar) => createBarangs(daftar, { pengajuanId: usulan?.id, satker }), { onSuccess: onClose });
  const galat = galatPerField(errors);

  const kodeValid = kodeBarangValid(form.kode_barang);
  const unit = Math.min(Math.max(Math.trunc(Number(jumlah)) || 0, 0), MAKS_UNIT);
  const awal = useNupBerikutnya(form.kode_barang, satker);
  const siap = kodeValid && awal !== undefined && unit > 0;
  const nups = siap ? Array.from({ length: unit }, (_, i) => awal + i) : [];

  // Ruangan dan pemegang mengikuti satker
  const gantiSatker = (kode) => {
    setSatker(kode);
    setForm((lama) => ({ ...lama, ruangan_id: '', pegawai_nip_baru: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const masalah = periksaTipe(form);
    setErrorTipe(masalah);
    if (masalah || !siap) return;
    const data = keDataBarang(form);
    jalankan(nups.map((nup) => ({ ...data, nup })));
  };

  return (
    <Modal isOpen onClose={onClose} title={usulan ? `Daftarkan Barang dari ${usulan.nomor_pengajuan}` : 'Tambah Unit Bulk'}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {!usulan && <PilihSatker value={satker} onChange={gantiSatker} error={galat.satuan_kerja_kode} />}
        <BarangFields form={form} setForm={setForm} satker={satker} errors={{ ...galat, jenis_bmn: form.jenis_bmn ? galat.jenis_bmn : errorTipe }} />
        <FormField label="Jumlah unit" required htmlFor="jumlah-unit" hint={`Maksimal ${MAKS_UNIT} unit sekali tambah.`}>
          <Input id="jumlah-unit" type="number" min="1" max={MAKS_UNIT} step="1" required value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
        </FormField>

        <section className="rounded-xl bg-gray-50 dark:bg-gray-900/50 p-4" aria-live="polite">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Pratinjau NUP</h4>
          {!kodeValid && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Isi kode barang 10 digit untuk melihat NUP yang akan dibuat.</p>}
          {kodeValid && awal === undefined && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Memeriksa NUP terakhir...</p>}
          {siap && (
            <>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {unit} unit, NUP {nups[0]}{unit > 1 && ` sampai ${nups.at(-1)}`}. Pemegang: {form.pegawai_nip_baru ? 'sesuai pilihan' : 'Belum Ditetapkan'}.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {nups.slice(0, CONTOH_TAMPIL).map((nup) => (
                  <span key={nup} className="px-2 py-1 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs">{form.kode_barang}.{nup}</span>
                ))}
                {unit > CONTOH_TAMPIL && <span className="px-2 py-1 text-xs text-gray-500">dan {unit - CONTOH_TAMPIL} lainnya</span>}
              </div>
            </>
          )}
        </section>

        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Layers size={16} />} disabled={proses || unit < 1 || (kodeValid && !siap)}>Tambah {unit} Unit</Button>
        </div>
      </form>
    </Modal>
  );
};

export default UnitBulkModal;
