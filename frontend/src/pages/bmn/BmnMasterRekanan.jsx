import React from 'react';
import Card from '../../components/ui/Card';
import BmnPage, { JALUR_MASTER } from './shared/BmnPage';
import { NAV_DATA_MASTER } from './shared/utils/navigasi';
import MasterRekananTab from './data-master/components/MasterRekananTab';

/** Daftar rekanan servis untuk Tindak Lanjut. */
const BmnMasterRekanan = () => (
  <BmnPage
    title="Data Master BMN"
    subtitle="Kelola daftar rekanan yang mengerjakan perbaikan."
    icon="inventory_2"
    izin="data_master"
    jalur={JALUR_MASTER}
    jejak={[{ label: 'Rekanan BMN' }]}
    nav={NAV_DATA_MASTER}
  >
    <Card><MasterRekananTab /></Card>
  </BmnPage>
);

export default BmnMasterRekanan;
