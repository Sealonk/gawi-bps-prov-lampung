import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DoorOpen, Package, QrCode, Users } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import BmnPage from './shared/BmnPage';
import BarangFilter from './shared/BarangFilter';
import BarangDetailModal from './shared/BarangDetailModal';
import BarangBerpindahModal from './shared/BarangBerpindahModal';
import { PERAN, RUANGAN } from '../../constants/bmnDemo';
import QrRuanganModal from './dbr/components/QrRuanganModal';
import { useBmnPeran, useTabel } from './shared/hooks/useBmn';
import MonitoringStats from './monitoring/components/MonitoringStats';
import PersetujuanPerpindahanPanel from './monitoring/components/PersetujuanPerpindahanPanel';
import PerBarangTable from './monitoring/components/PerBarangTable';
import PerKelompokTable from './monitoring/components/PerKelompokTable';

const TABS = [
  { key: 'barang', label: 'Per Barang', icon: <Package size={14} />, variant: 'blue' },
  { key: 'orang', label: 'Per Orang', icon: <Users size={14} />, variant: 'violet' },
  { key: 'ruangan', label: 'Per Ruangan', icon: <DoorOpen size={14} />, variant: 'teal' },
];

const BmnMonitoring = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { peran } = useBmnPeran();
  const [tab, setTab] = useState(() => (searchParams.get('kelompok') === 'ruangan' ? 'ruangan' : 'barang'));
  const [qrRuangan, setQrRuangan] = useState(null);
  const [pindah, setPindah] = useState(null);
  const tabel = useTabel();
  const barangId = searchParams.get('barang');

  const bukaDetail = (barang) => setSearchParams({ barang: barang.id });
  const tutupDetail = () => setSearchParams({}, { replace: true });
  const gantiTab = (key) => {
    setTab(key);
    tabel.setPage(1);
  };
  const mulaiPindah = (barang) => {
    tutupDetail();
    setPindah(barang);
  };

  return (
    <BmnPage
      title="Monitoring BMN"
      subtitle="Pantau kondisi, pemegang, dan lokasi barang, atau buka Daftar Barang Ruangan (DBR)."
      icon="monitoring"
    >
      {peran === PERAN.ADMIN_BMN && <PersetujuanPerpindahanPanel sorotId={searchParams.get('perpindahan')} />}
      <MonitoringStats kondisi={tabel.filter.kondisi} onKondisi={(kondisi) => tabel.setFilter({ kondisi })} />
      <Card>
        <SummaryPillTabs items={TABS} activeKey={tab} onChange={gantiTab} />
        <TableToolbar
          search={tabel.search}
          onSearchChange={tabel.setSearch}
          searchPlaceholder="Cari barang, orang, ruangan"
          extraFilters={<BarangFilter filter={tabel.filter} onChange={tabel.setFilter} />}
          actions={tab === 'ruangan' && <Button intent="submit" className="whitespace-nowrap" leftIcon={<QrCode size={18} />} onClick={() => setQrRuangan(RUANGAN)}>Cetak Semua QR</Button>}
        />
        {tab === 'barang' ? (
          <PerBarangTable tabel={tabel} onDetail={bukaDetail} onPindah={setPindah} />
        ) : (
          <PerKelompokTable key={tab} kelompok={tab} tabel={tabel} onDetail={bukaDetail} onQr={setQrRuangan} />
        )}
      </Card>

      {barangId && (
        <BarangDetailModal
          key={barangId}
          barangId={barangId}
          tabAwal={searchParams.get('tab') === 'histori' ? 'histori' : 'ringkasan'}
          onClose={tutupDetail}
          onPindah={mulaiPindah}
        />
      )}
      {qrRuangan && <QrRuanganModal ruangans={qrRuangan} onClose={() => setQrRuangan(null)} />}
      {pindah && <BarangBerpindahModal barang={pindah} onClose={() => setPindah(null)} />}
    </BmnPage>
  );
};

export default BmnMonitoring;
