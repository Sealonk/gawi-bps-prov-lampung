import { Archive, Boxes, DoorOpen, FileCheck, Wrench } from 'lucide-react';

/** Halaman dalam menu Data Master BMN. */
export const NAV_DATA_MASTER = {
  label: 'Halaman Data Master BMN',
  items: [
    { key: 'barang', label: 'Master Barang', Ikon: Boxes, to: '/bmn/data-master/barang' },
    { key: 'ruangan', label: 'Master Ruangan', Ikon: DoorOpen, to: '/bmn/data-master/ruangan' },
    { key: 'rekanan', label: 'Master Rekanan', Ikon: Wrench, to: '/bmn/data-master/rekanan' },
  ],
};

/** Dua halaman dalam menu Penghapusan BMN. */
export const NAV_PENGHAPUSAN = {
  label: 'Halaman Penghapusan BMN',
  items: [
    { key: 'usulan', label: 'Penampungan / Usulan', Ikon: Archive, to: '/bmn/penghapusan/usulan' },
    { key: 'sk', label: 'SK Penghapusan', Ikon: FileCheck, to: '/bmn/penghapusan/sk' },
  ],
};
