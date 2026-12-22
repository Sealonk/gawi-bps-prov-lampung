import { useSyncExternalStore } from 'react';
import { getPeran, subscribe } from '../services/bmn/bmnDemoStore';
import { punyaIzin } from '../constants/bmnDemo';

const MENU = [
  { to: '/bmn/data-master', label: 'Data Master BMN', izin: 'data_master' },
  { to: '/bmn/monitoring', label: 'Monitoring BMN' },
  { to: '/bmn/pengajuan', label: 'Pengajuan BMN' },
  { to: '/bmn/tindak-lanjut', label: 'Tindak Lanjut BMN', izin: 'tindak_lanjut' },
  { to: '/bmn/penghapusan', label: 'Penghapusan / Pemusnahan', izin: 'penghapusan' },
  { to: '/bmn/scan', label: 'Scan QR BMN' },
];

/** Submenu BMN sesuai peran simulasi yang sedang aktif. */
const useBmnMenu = () => {
  const peran = useSyncExternalStore(subscribe, getPeran);
  return MENU.filter((menu) => punyaIzin(peran, menu.izin));
};

export default useBmnMenu;
