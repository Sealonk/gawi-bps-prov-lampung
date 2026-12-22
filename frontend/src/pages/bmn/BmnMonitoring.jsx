import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DoorOpen, Package, Users } from 'lucide-react';
import Card from '../../components/ui/Card';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import BmnPage from './shared/BmnPage';
import BarangFilter from './shared/BarangFilter';
import BarangDetailModal from './shared/BarangDetailModal';
import BarangBerpindahModal from './shared/BarangBerpindahModal';
import { useTabel } from './shared/hooks/useBmn';
import MonitoringStats from './monitoring/components/MonitoringStats';
import PerBarangTable from './monitoring/components/PerBarangTable';
import PerKelompokTable from './monitoring/components/PerKelompokTable';

const TABS = [
  { key: 'barang', label: 'Per Barang', icon: <Package size={14} />, variant: 'blue' },
  { key: 'orang', label: 'Per Orang', icon: <Users size={14} />, variant: 'violet' },
  { key: 'ruangan', label: 'Per Ruangan', icon: <DoorOpen size={14} />, variant: 'teal' },
];

const BmnMonitoring = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState('barang');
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
      subtitle="Pantau kondisi, pemegang, dan lokasi barang. Halaman ini hanya untuk melihat data."
      icon="monitoring"
    >
      <MonitoringStats />
      <Card>
        <SummaryPillTabs items={TABS} activeKey={tab} onChange={gantiTab} />
        <TableToolbar
          search={tabel.search}
          onSearchChange={tabel.setSearch}
          searchPlaceholder="Cari barang, orang, ruangan"
          extraFilters={<BarangFilter filter={tabel.filter} onChange={tabel.setFilter} />}
        />
        {tab === 'barang' ? (
          <PerBarangTable tabel={tabel} onDetail={bukaDetail} onPindah={setPindah} />
        ) : (
          <PerKelompokTable key={tab} kelompok={tab} tabel={tabel} onDetail={bukaDetail} />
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
      {pindah && <BarangBerpindahModal barang={pindah} onClose={() => setPindah(null)} />}
    </BmnPage>
  );
};

export default BmnMonitoring;
