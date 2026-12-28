import React, { useState } from 'react';
import { Send } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { isiRekomendasiTi } from '../../../../services/bmn/perbaikanService';
import FormField, { TextArea } from '../../shared/FormField';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';

/** Rekomendasi wajib diisi Admin TI sebelum pengajuan diteruskan. */
const RekomendasiForm = ({ pengajuan }) => {
  const [isi, setIsi] = useState('');
  const { profil } = useBmnPeran();
  const { jalankan, proses } = useBmnAksi((teks) => isiRekomendasiTi(pengajuan.id, teks));

  return (
    <form onSubmit={(e) => { e.preventDefault(); jalankan(isi); }} className="space-y-3">
      <FormField label="Rekomendasi Tim TI" required htmlFor="rekomendasi">
        <TextArea id="rekomendasi" rows={4} required value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Hasil pemeriksaan dan saran perbaikan" />
      </FormField>
      <p className="text-xs text-gray-500 dark:text-gray-400">Nama {profil.nama} dan waktu pengisian dicatat untuk audit.</p>
      <Button type="submit" intent="submit" className="w-full" leftIcon={<Send size={16} />} disabled={proses || !isi.trim()}>Teruskan ke Admin BMN</Button>
    </form>
  );
};

export default RekomendasiForm;
