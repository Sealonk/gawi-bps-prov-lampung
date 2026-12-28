import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Archive, FileCheck } from 'lucide-react';
import Card from '../../components/ui/Card';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import BmnPage from './shared/BmnPage';
import PenampunganTab from './penghapusan/components/PenampunganTab';
import SkTab from './penghapusan/components/SkTab';

const TABS = [
  { key: 'penampungan', label: 'Penampungan / Usulan', icon: <Archive size={14} />, variant: 'amber' },
  { key: 'sk', label: 'SK Penghapusan', icon: <FileCheck size={14} />, variant: 'emerald' },
];

const BmnPenghapusan = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'sk' ? 'sk' : 'penampungan';

  return (
    <BmnPage
      title="Penghapusan BMN"
      subtitle="Barang Rusak Berat ditampung, diusulkan, lalu dihapuskan bersama lewat satu SK."
      icon="delete_forever"
      izin="penghapusan"
    >
      <Card>
        <SummaryPillTabs items={TABS} activeKey={tab} onChange={(key) => setSearchParams({ tab: key })} />
        {tab === 'sk' ? <SkTab /> : <PenampunganTab />}
      </Card>
    </BmnPage>
  );
};

export default BmnPenghapusan;
