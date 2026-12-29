import React, { useState } from 'react';
import { Plus, Truck } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Select from '../../../../components/ui/Select';
import { gantiRekanan, teruskanKeRekanan } from '../../../../services/bmn/perbaikanService';
import { getRekanans } from '../../../../services/bmn/rekananService';
import RekananFormModal from '../../data-master/components/RekananFormModal';
import FormField from '../../shared/FormField';
import { useBmnAksi, useBmnQuery } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

/**
 * Memilih rekanan untuk perbaikan.
 *
 * @param {boolean} [ganti] - Pindah dari rekanan sebelumnya; alasan wajib dan masuk riwayat
 */
const TeruskanRekananModal = ({ pengajuan: p, ganti = false, onClose }) => {
  const [rekananId, setRekananId] = useState('');
  const [catatan, setCatatan] = useState('');
  const [tambah, setTambah] = useState(false);
  const { data } = useBmnQuery(['rekanan', 'aktif'], () => getRekanans({ status: 'aktif', per_page: 500 }));
  const { jalankan, proses } = useBmnAksi(
    (teks) => (ganti ? gantiRekanan(p.id, { rekanan_id: rekananId, alasan: teks }) : teruskanKeRekanan(p.id, { rekanan_id: rekananId, catatan: teks })),
    { onSuccess: onClose }
  );
  const pilihan = (data?.data ?? []).filter((r) => r.satuan_kerja_kode === p.satuan_kerja_kode && (!ganti || r.id !== p.rekanan_id));

  // Bergantian, bukan bertumpuk, agar form rekanan tidak bersarang di form ini
  if (tambah) return <RekananFormModal rekanan={{ satuan_kerja_kode: p.satuan_kerja_kode }} onClose={() => setTambah(false)} onTersimpan={(r) => setRekananId(String(r.id))} />;

  return (
    <CatatanModal
      title={ganti ? 'Ganti Rekanan' : 'Teruskan ke Rekanan'}
      label={ganti ? 'Alasan rekanan sebelumnya belum bisa memperbaiki' : 'Catatan (opsional)'}
      wajib={ganti}
      tombol={ganti ? 'Pindahkan' : 'Teruskan'}
      intent="edit"
      icon={<Truck size={16} />}
      proses={proses}
      valid={Boolean(rekananId)}
      awal={catatan}
      onKetik={setCatatan}
      onKirim={jalankan}
      onClose={onClose}
    >
      {ganti && <p className="text-sm text-gray-700 dark:text-gray-300">Rekanan sekarang: <strong>{p.rekanan?.nama}</strong>. Riwayatnya tetap tersimpan.</p>}
      <FormField label={ganti ? 'Rekanan baru' : 'Rekanan'} required htmlFor="rekanan">
        <Select id="rekanan" value={rekananId} onChange={(e) => setRekananId(e.target.value)}>
          <option value="">Pilih rekanan</option>
          {pilihan.map((r) => <option key={r.id} value={r.id}>{r.bidang ? `${r.nama} (${r.bidang})` : r.nama}</option>)}
        </Select>
      </FormField>
      <Button type="button" intent="cancel" leftIcon={<Plus size={16} />} onClick={() => setTambah(true)}>Tambah Rekanan Baru</Button>
    </CatatanModal>
  );
};

export default TeruskanRekananModal;
