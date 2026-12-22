import { useMemo, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { IS_BMN_DEMO } from '../lib/demoMode';
import { getSnapshot, subscribe } from '../services/bmn/bmnDemoStore';
import { isNotifikasiDemo, pilihNotifikasi, tandaiDibaca } from '../services/bmn/notifikasiService';

const EMPTY = [];

/**
 * Notifikasi contoh BMN untuk Header. Hanya muncul di halaman BMN atau pada mode demo,
 * sehingga modul lain tidak terpengaruh.
 */
const useBmnDemoNotifications = () => {
  const { pathname } = useLocation();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);
  const aktif = IS_BMN_DEMO || /^\/bmn(\/|$)/.test(pathname);
  const items = useMemo(() => (aktif ? pilihNotifikasi(snapshot) : EMPTY), [aktif, snapshot]);

  return {
    items,
    isDemo: isNotifikasiDemo,
    markAsRead: tandaiDibaca,
    markAllAsRead: () => {
      if (items.length > 0) tandaiDibaca();
    },
  };
};

export default useBmnDemoNotifications;
