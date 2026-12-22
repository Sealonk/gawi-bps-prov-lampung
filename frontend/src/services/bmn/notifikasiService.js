import { getSnapshot, ubahData } from './bmnDemoStore.js';
import { PROFIL_PERAN } from '../../constants/bmnDemo.js';

const PREFIX = 'bmn-demo-';

/** ID dummy tidak boleh dikirim ke API notifikasi. */
export const isNotifikasiDemo = (id) => String(id).startsWith(PREFIX);

const untukPeran = (peran) => (n) => n.untuk === peran && (!n.nip || n.nip === PROFIL_PERAN[peran].nip);

export const pilihNotifikasi = ({ data, peran }) => data.notifikasis.filter(untukPeran(peran));

/** Tanpa `id`, semua notifikasi milik peran aktif ditandai sudah dibaca. */
export const tandaiDibaca = (id) => {
  const cocok = untukPeran(getSnapshot().peran);
  ubahData((data) => {
    data.notifikasis = data.notifikasis.filter((n) => (id ? n.id !== id : !cocok(n)));
    return null;
  });
};
