import { useSyncExternalStore } from 'react';
import { getPeran, subscribe } from '../services/bmn/bmnDemoStore';
import { punyaIzin } from '../constants/bmnDemo';

/** Submenu BMN pada sidebar demo. `aktif` adalah awalan alamat yang ikut menandai menu. */
const SUBMENU = [
  { to: '/bmn/monitoring', label: 'Monitoring BMN', aktif: '/bmn/monitoring/' },
  { to: '/bmn/pengajuan', label: 'Pengajuan BMN', aktif: '/bmn/pengajuan/' },
  { to: '/bmn/tindak-lanjut', label: 'Tindak Lanjut BMN', aktif: '/bmn/tindak-lanjut/', izin: 'tindak_lanjut' },
  { to: '/bmn/penghapusan/usulan', label: 'Penghapusan BMN', aktif: '/bmn/penghapusan/', izin: 'penghapusan' },
];

/** Data Master BMN berada di grup MASTER > Data, bukan di grup BMN. */
const DATA_MASTER = { to: '/bmn/data-master/barang', label: 'Data Master BMN', aktif: '/bmn/data-master/', izin: 'data_master' };

/** Menu BMN pada sidebar demo sesuai peran simulasi yang sedang aktif. */
const useBmnMenu = () => {
  const peran = useSyncExternalStore(subscribe, getPeran);
  return {
    submenu: SUBMENU.filter((menu) => punyaIzin(peran, menu.izin)),
    dataMaster: punyaIzin(peran, DATA_MASTER.izin) ? DATA_MASTER : null,
  };
};

export default useBmnMenu;
