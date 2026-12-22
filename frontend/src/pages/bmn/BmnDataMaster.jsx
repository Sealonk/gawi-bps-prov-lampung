import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Boxes, Wrench } from 'lucide-react';
import Card from '../../components/ui/Card';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import BmnPage from './shared/BmnPage';
import MasterBarangTab from './data-master/components/MasterBarangTab';
import MasterRekananTab from './data-master/components/MasterRekananTab';

const TABS = [
  { key: 'barang', label: 'Master Barang BMN', icon: <Boxes size={14} />, variant: 'blue' },
  { key: 'rekanan', label: 'Master Rekanan', icon: <Wrench size={14} />, variant: 'teal' },
];

const BmnDataMaster = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'rekanan' ? 'rekanan' : 'barang';

  return (
    <BmnPage
      title="Data Master BMN"
      subtitle="Kelola daftar barang dan rekanan sebagai sumber data semua menu BMN."
      icon="inventory_2"
      izin="data_master"
    >
      <Card>
        <SummaryPillTabs items={TABS} activeKey={tab} onChange={(key) => setSearchParams({ tab: key })} />
        {tab === 'barang' ? <MasterBarangTab /> : <MasterRekananTab />}
      </Card>
    </BmnPage>
  );
};

export default BmnDataMaster;
