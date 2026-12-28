import React from 'react';
import Card from '../../components/ui/Card';
import BmnPage from './shared/BmnPage';
import { NAV_PENGHAPUSAN } from './shared/utils/navigasi';
import PenampunganTab from './penghapusan/components/PenampunganTab';

/** Barang Rusak Berat yang menunggu diusulkan atau dihapuskan. */
const BmnUsulanPenghapusan = () => (
  <BmnPage
    title="Penghapusan BMN"
    subtitle="Barang Rusak Berat ditampung di sini, lalu ditandai untuk diusulkan."
    icon="delete_forever"
    izin="penghapusan"
    jejak={[{ label: 'Penghapusan', to: '/bmn/penghapusan/usulan' }, { label: 'Usulan' }]}
    nav={NAV_PENGHAPUSAN}
  >
    <Card><PenampunganTab /></Card>
  </BmnPage>
);

export default BmnUsulanPenghapusan;
