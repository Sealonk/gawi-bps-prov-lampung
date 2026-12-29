import React from 'react';
import Card from '../../components/ui/Card';
import BmnPage, { JALUR_MASTER } from './shared/BmnPage';
import { NAV_DATA_MASTER } from './shared/utils/navigasi';
import MasterRuanganTab from './data-master/components/MasterRuanganTab';

/** Daftar ruangan untuk lokasi barang dan Daftar Barang Ruangan (DBR). */
const BmnMasterRuangan = () => (
  <BmnPage
    title="Data Master BMN"
    subtitle="Kelola ruangan, penanggung jawab, dan QR pintunya."
    icon="inventory_2"
    izin="data_master"
    jalur={JALUR_MASTER}
    jejak={[{ label: 'Ruangan BMN' }]}
    nav={NAV_DATA_MASTER}
  >
    <Card><MasterRuanganTab /></Card>
  </BmnPage>
);

export default BmnMasterRuangan;
