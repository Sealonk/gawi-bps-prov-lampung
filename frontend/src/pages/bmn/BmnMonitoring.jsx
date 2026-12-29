import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Armchair, Boxes, DoorOpen, Monitor, Package, QrCode, Users } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import BmnPage from './shared/BmnPage';
import BarangFilter from './shared/BarangFilter';
import BarangDetailModal from './shared/BarangDetailModal';
import BarangBerpindahModal from './shared/BarangBerpindahModal';
import QrRuanganModal from './dbr/components/QrRuanganModal';
import NavHalaman from './shared/NavHalaman';
import TombolScanQr from './shared/TombolScanQr';
import { getBarangs } from '../../services/bmn/barangService';
import { getRuangans } from '../../services/bmn/ruanganService';
import { useBmnPeran, useBmnQuery, useTabel } from './shared/hooks/useBmn';
import MonitoringStats from './monitoring/components/MonitoringStats';
import PersetujuanPerpindahanPanel from './monitoring/components/PersetujuanPerpindahanPanel';
import PerBarangTable from './monitoring/components/PerBarangTable';
import PerKelompokTable from './monitoring/components/PerKelompokTable';

const TABS = [
  { key: 'barang', label: 'Per Barang', Ikon: Package },
  { key: 'orang', label: 'Per Orang', Ikon: Users },
  { key: 'ruangan', label: 'Per Ruangan', Ikon: DoorOpen },
];
const PILL = [
  { key: '', jumlah: 'aktif', label: 'Semua', variant: 'slate', icon: <Boxes size={14} /> },
  { key: 'tik', jumlah: 'tik', label: 'TIK', variant: 'blue', icon: <Monitor size={14} /> },
  { key: 'non_tik', jumlah: 'non_tik', label: 'Non-TIK', variant: 'teal', icon: <Armchair size={14} /> },
];

const BmnMonitoring = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { bisa } = useBmnPeran();
  const admin = bisa('data_master');
  const [tab, setTab] = useState(() => (searchParams.get('kelompok') === 'ruangan' ? 'ruangan' : 'barang'));
  const [qrRuangan, setQrRuangan] = useState(null);
  const [pindah, setPindah] = useState(null);
  const tabel = useTabel({ kategori: '' });
  const { search, kondisi, tipe } = tabel.params;
  const { data: ringkasan } = useBmnQuery(['barang-jumlah', { search, kondisi, tipe }], () => getBarangs({ search, kondisi, tipe, per_page: 1 }));
  // Alamat QR pintu hanya dikirim server kepada Admin BMN
  const { data: ruangan } = useBmnQuery(['ruangan', 'qr'], () => getRuangans({ status: 'aktif', per_page: 500 }), { enabled: admin && tab === 'ruangan' });
  const ruangans = ruangan?.data ?? [];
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
      actions={<TombolScanQr />}
    >
      {admin && <PersetujuanPerpindahanPanel sorotId={searchParams.get('perpindahan')} />}
      <MonitoringStats kondisi={tabel.filter.kondisi} onKondisi={(kondisi) => tabel.setFilter({ kondisi })} />
      <Card>
        <NavHalaman items={TABS} aktif={tab} onChange={gantiTab} label="Tampilan monitoring" />
        <SummaryPillTabs
          items={PILL.map((p) => ({ ...p, count: ringkasan?.jumlah[p.jumlah] ?? 0 }))}
          activeKey={tabel.filter.kategori}
          onChange={(kategori) => tabel.setFilter({ kategori })}
        />
        <TableToolbar
          search={tabel.search}
          onSearchChange={tabel.setSearch}
          searchPlaceholder="Cari barang, orang, ruangan"
          extraFilters={<BarangFilter filter={tabel.filter} onChange={tabel.setFilter} />}
          actions={ruangans.length > 0 && tab === 'ruangan' && <Button intent="submit" className="whitespace-nowrap" leftIcon={<QrCode size={18} />} onClick={() => setQrRuangan(ruangans)}>Cetak Semua QR</Button>}
        />
        {tab === 'barang' ? (
          <PerBarangTable tabel={tabel} onDetail={bukaDetail} onPindah={setPindah} />
        ) : (
          <PerKelompokTable key={tab} kelompok={tab} tabel={tabel} ruangans={ruangans} onDetail={bukaDetail} onQr={setQrRuangan} />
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
