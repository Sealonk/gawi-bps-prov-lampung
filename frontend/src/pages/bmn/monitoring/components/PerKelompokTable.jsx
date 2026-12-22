import React, { useState } from 'react';
import { AlertTriangle, List } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { getBarangPerKelompok } from '../../../../services/bmn/barangService';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import { useBmnQuery } from '../../shared/hooks/useBmn';
import KelompokModal from './KelompokModal';

const LABEL = { orang: 'Pemegang', ruangan: 'Ruangan' };

/** Barang dikelompokkan per orang atau per ruangan. */
const PerKelompokTable = ({ kelompok, tabel, onDetail }) => {
  const { data, isPending, error } = useBmnQuery(
    ['barang-kelompok', kelompok, tabel.params],
    () => getBarangPerKelompok(kelompok, tabel.params)
  );
  const [grup, setGrup] = useState(null);

  const columns = [
    { key: 'nama', label: LABEL[kelompok], render: (g) => <span className="font-medium">{g.nama}</span> },
    { key: 'total', label: 'Jumlah barang', render: (g) => g.total },
    { key: 'baik', label: 'Baik', render: (g) => g.baik },
    { key: 'rusak', label: 'Rusak', render: (g) => g.rusak },
    {
      key: 'sla',
      label: 'Keterangan',
      render: (g) => (g.lewat_sla ? <Badge warna="merah" icon={<AlertTriangle size={12} />}>Ada yang lewat 5 hari kerja</Badge> : '-'),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (g) => <Button intent="cancel" leftIcon={<List size={16} />} onClick={() => setGrup(g)}>Lihat Barang</Button>,
    },
  ];

  return (
    <>
      <BmnTable
        columns={columns}
        hasil={data}
        loading={isPending}
        error={error}
        rowKey={(g) => g.nama}
        isMerah={(g) => g.lewat_sla}
        onPageChange={tabel.setPage}
        kosong="Tidak ada data yang cocok."
      />
      {grup && (
        <KelompokModal
          grup={grup}
          onClose={() => setGrup(null)}
          onDetail={(barang) => { setGrup(null); onDetail(barang); }}
        />
      )}
    </>
  );
};

export default PerKelompokTable;
