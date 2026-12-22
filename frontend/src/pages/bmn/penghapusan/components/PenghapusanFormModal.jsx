import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { getKandidatPenghapusan, simpanPenghapusan } from '../../../../services/bmn/penghapusanService';
import { toIsoDate } from '../../../../lib/dateUtils';
import FormField, { TextArea } from '../../shared/FormField';
import { useBmnAksi, useBmnQuery } from '../../shared/hooks/useBmn';

/** Form penghapusan, tersimpan sebagai draft sampai diselesaikan dari tabel. */
const PenghapusanFormModal = ({ penghapusan, onClose }) => {
  const edit = Boolean(penghapusan.id);
  const [form, setForm] = useState({
    bmn_barang_id: penghapusan.bmn_barang_id ?? '',
    metode: penghapusan.metode ?? 'Penghapusan',
    alasan: penghapusan.alasan ?? '',
    nomor_sk_penghapusan: penghapusan.nomor_sk_penghapusan ?? '',
    tanggal_penghapusan: penghapusan.tanggal_penghapusan ?? '',
  });
  const { data: kandidat, isPending } = useBmnQuery(['penghapusan-kandidat'], getKandidatPenghapusan, { enabled: !edit });
  const { jalankan, proses } = useBmnAksi((isi) => simpanPenghapusan(penghapusan.id, isi), { onSuccess: onClose });
  const isi = (field) => ({ id: field, value: form[field], onChange: (e) => setForm({ ...form, [field]: e.target.value }) });

  const handleSubmit = (e) => {
    e.preventDefault();
    jalankan({ ...form, bmn_barang_id: Number(form.bmn_barang_id) });
  };

  return (
    <Modal isOpen onClose={onClose} title={edit ? 'Ubah Draft Penghapusan' : 'Form Penghapusan / Pemusnahan'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Barang" required htmlFor="bmn_barang_id" hint="Hanya barang Rusak Berat tanpa pengajuan aktif.">
          {edit ? (
            <Input id="bmn_barang_id" disabled value={`${penghapusan.barang.nama_barang}, NUP ${penghapusan.barang.nup}`} />
          ) : (
            <Select {...isi('bmn_barang_id')} required disabled={isPending}>
              <option value="">{!isPending && kandidat?.length === 0 ? 'Tidak ada barang Rusak Berat' : 'Pilih barang'}</option>
              {kandidat?.map((b) => <option key={b.id} value={b.id}>{b.nama_barang}, NUP {b.nup}</option>)}
            </Select>
          )}
        </FormField>
        <FormField label="Jenis" required htmlFor="metode">
          <Select {...isi('metode')}><option>Penghapusan</option><option>Pemusnahan</option></Select>
        </FormField>
        <FormField label="Alasan" required htmlFor="alasan"><TextArea {...isi('alasan')} required /></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nomor SK" htmlFor="nomor_sk_penghapusan" hint="Wajib sebelum diselesaikan"><Input {...isi('nomor_sk_penghapusan')} /></FormField>
          <FormField label="Tanggal penghapusan" htmlFor="tanggal_penghapusan" hint="Wajib sebelum diselesaikan"><Input {...isi('tanggal_penghapusan')} type="date" max={toIsoDate()} /></FormField>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Save size={16} />} disabled={proses}>Simpan Draft</Button>
        </div>
      </form>
    </Modal>
  );
};

export default PenghapusanFormModal;
