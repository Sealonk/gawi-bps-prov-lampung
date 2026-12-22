import React, { useState } from 'react';
import { Truck } from 'lucide-react';
import Select from '../../../../components/ui/Select';
import { getRekanans } from '../../../../services/bmn/rekananService';
import { teruskanKeRekanan } from '../../../../services/bmn/tindakLanjutService';
import FormField from '../../shared/FormField';
import { useBmnAksi, useBmnQuery } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

const TeruskanRekananModal = ({ pengajuan, onClose }) => {
  const [rekananId, setRekananId] = useState('');
  const { data } = useBmnQuery(['rekanan', 'aktif'], () => getRekanans({ aktif: true, per_page: 100 }));
  const { jalankan, proses } = useBmnAksi(
    (catatan) => teruskanKeRekanan(pengajuan.id, { rekanan_id: rekananId, catatan }),
    { onSuccess: onClose }
  );

  return (
    <CatatanModal title="Teruskan ke Rekanan" label="Catatan (opsional)" tombol="Teruskan" intent="edit" icon={<Truck size={16} />} proses={proses} valid={Boolean(rekananId)} onKirim={jalankan} onClose={onClose}>
      <FormField label="Rekanan" required htmlFor="rekanan">
        <Select id="rekanan" value={rekananId} onChange={(e) => setRekananId(e.target.value)}>
          <option value="">Pilih rekanan</option>
          {data?.data.map((r) => <option key={r.id} value={r.id}>{r.nama} ({r.bidang})</option>)}
        </Select>
      </FormField>
    </CatatanModal>
  );
};

export default TeruskanRekananModal;
