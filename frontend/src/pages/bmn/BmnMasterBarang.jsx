import React from 'react';
import Card from '../../components/ui/Card';
import BmnPage, { JALUR_MASTER } from './shared/BmnPage';
import { NAV_DATA_MASTER } from './shared/utils/navigasi';
import MasterBarangTab from './data-master/components/MasterBarangTab';

/** Daftar semua barang sebagai sumber data menu BMN. */
const BmnMasterBarang = () => (
  <BmnPage
    title="Data Master BMN"
    subtitle="Kelola daftar barang sebagai sumber data semua menu BMN."
    icon="inventory_2"
    izin="data_master"
    jalur={JALUR_MASTER}
    jejak={[{ label: 'Barang BMN' }]}
    nav={NAV_DATA_MASTER}
  >
    <Card><MasterBarangTab /></Card>
  </BmnPage>
);

export default BmnMasterBarang;
