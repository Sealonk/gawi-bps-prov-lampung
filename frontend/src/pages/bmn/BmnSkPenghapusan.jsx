import React from 'react';
import Card from '../../components/ui/Card';
import BmnPage from './shared/BmnPage';
import { NAV_PENGHAPUSAN } from './shared/utils/navigasi';
import SkTab from './penghapusan/components/SkTab';

/** SK penghapusan kolektif dan arsipnya. */
const BmnSkPenghapusan = () => (
  <BmnPage
    title="Penghapusan BMN"
    subtitle="Barang yang sudah diusulkan dihapuskan bersama lewat satu SK."
    icon="delete_forever"
    izin="penghapusan"
    jejak={[{ label: 'Penghapusan', to: '/bmn/penghapusan/usulan' }, { label: 'SK' }]}
    nav={NAV_PENGHAPUSAN}
  >
    <Card><SkTab /></Card>
  </BmnPage>
);

export default BmnSkPenghapusan;
