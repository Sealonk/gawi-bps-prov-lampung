import { useBmnPeran } from '../pages/bmn/shared/hooks/useBmn';

/** Submenu BMN pada sidebar. `aktif` adalah awalan alamat yang ikut menandai menu. */
const SUBMENU = [
  { to: '/bmn/monitoring', label: 'Monitoring BMN', aktif: '/bmn/monitoring/' },
  { to: '/bmn/pengajuan', label: 'Pengajuan BMN', aktif: '/bmn/pengajuan/' },
  { to: '/bmn/tindak-lanjut', label: 'Tindak Lanjut BMN', aktif: '/bmn/tindak-lanjut/', izin: 'tindak_lanjut' },
  { to: '/bmn/penghapusan/usulan', label: 'Penghapusan BMN', aktif: '/bmn/penghapusan/', izin: 'penghapusan' },
];

/** Data Master BMN berada di grup MASTER > Data, bukan di grup BMN. */
const DATA_MASTER = { to: '/bmn/data-master/barang', label: 'Data Master BMN', aktif: '/bmn/data-master/', izin: 'data_master' };

/** Menu BMN pada sidebar sesuai izin pengguna. */
const useBmnMenu = () => {
  const { bisa } = useBmnPeran();
  return {
    submenu: SUBMENU.filter((menu) => bisa(menu.izin)),
    dataMaster: bisa(DATA_MASTER.izin) ? DATA_MASTER : null,
  };
};

export default useBmnMenu;
