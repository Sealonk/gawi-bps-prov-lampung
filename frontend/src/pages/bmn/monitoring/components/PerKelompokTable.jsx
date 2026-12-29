import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ClipboardList, List, QrCode } from 'lucide-react';
import { infoKondisi } from '../../../../constants/bmn';
import Button from '../../../../components/ui/Button';
import { getBarangPerKelompok } from '../../../../services/bmn/barangService';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import { useBmnQuery } from '../../shared/hooks/useBmn';
import KelompokModal from './KelompokModal';

const LABEL = { orang: 'Pemegang', ruangan: 'Ruangan' };

/** Barang dikelompokkan per orang atau per ruangan. `ruangans` hanya berisi data bagi Admin BMN, untuk cetak QR. */
const PerKelompokTable = ({ kelompok, tabel, ruangans, onDetail, onQr }) => {
  const { data, isPending, error } = useBmnQuery(
    ['barang-kelompok', kelompok, tabel.params],
    () => getBarangPerKelompok(kelompok, tabel.params)
  );
  const navigate = useNavigate();
  const [grup, setGrup] = useState(null);

  const columns = [
    { key: 'nama', label: LABEL[kelompok], render: (g) => <span className="font-medium">{g.nama}</span> },
    { key: 'total', label: 'Jumlah barang', render: (g) => g.total },
    {
      key: 'kondisi',
      label: 'Kondisi',
      render: (g) => (
        <div className="flex flex-wrap gap-1.5">
          {g.per_kondisi.filter((k) => k.jumlah > 0).map((k) => <Badge key={k.kondisi} warna={infoKondisi(k.kondisi).warna}>{k.kondisi}: {k.jumlah}</Badge>)}
        </div>
      ),
    },
    {
      key: 'sla',
      label: 'Keterangan',
      render: (g) => (g.lewat_sla ? <Badge warna="merah" icon={<AlertTriangle size={12} />}>Ada yang lewat 5 hari kerja</Badge> : '-'),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (g) => (
        <div className="flex items-center gap-2">
          <Button intent="cancel" className="whitespace-nowrap" leftIcon={<List size={16} />} onClick={() => setGrup(g)}>Lihat Barang</Button>
          {g.ruangan_id && (
            <>
              <Button intent="view" className="whitespace-nowrap" leftIcon={<ClipboardList size={16} />} onClick={() => navigate(`/bmn/monitoring/dbr/${g.ruangan_id}`)}>Buka DBR</Button>
              {ruangans.some((r) => r.id === g.ruangan_id) && <Button intent="neutral" className="text-gray-600 dark:text-gray-300" title="Cetak QR Ruangan" aria-label={`Cetak QR ${g.nama}`} leftIcon={<QrCode size={18} />} onClick={() => onQr(ruangans.filter((r) => r.id === g.ruangan_id))} />}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <BmnTable
        columns={columns}
        hasil={data}
        loading={isPending}
        error={error}
        rowKey={(g) => g.kunci}
        isMerah={(g) => g.lewat_sla}
        onPageChange={tabel.setPage}
        kosong="Tidak ada data yang cocok."
      />
      {grup && (
        <KelompokModal
          grup={grup}
          kelompok={kelompok}
          filter={tabel.params}
          onClose={() => setGrup(null)}
          onDetail={(barang) => { setGrup(null); onDetail(barang); }}
        />
      )}
    </>
  );
};

export default PerKelompokTable;
