import React from 'react';
import { ROLES } from '../../../constants/roles';
import { IS_BMN_DEMO } from '../../../lib/demoMode';

/**
 * Perilaku sidebar khusus demo BMN: semua menu GAWI tampil, tetapi hanya menu BMN yang aktif.
 * Di luar mode demo, tidak ada satu pun aturan di berkas ini yang berlaku.
 */
export const PESAN_NONAKTIF = 'Tersedia di aplikasi penuh, nonaktif pada demo BMN';

/** Role untuk menghitung menu saja, agar sidebar tampil lengkap. Hak akses pengguna demo tidak berubah. */
export const USER_MENU_DEMO = {
  roles: [
    ROLES.GENERAL_SUPERADMIN, ROLES.PERJADIN_SUPERADMIN, ROLES.RAPAT_SUPERADMIN, ROLES.DOKUMEN_SUPERADMIN,
    ROLES.KEUANGAN_SUPERADMIN, ROLES.INFORMASI_SUPERADMIN, ROLES.AKTIVITAS_SUPERADMIN,
  ].map((name) => ({ name })),
};

const alamatBmn = (to) => typeof to === 'string' && /^\/bmn(\/|$)/.test(to);

const punyaMenuBmn = (nodes) =>
  React.Children.toArray(nodes).some(
    (child) => React.isValidElement(child) && (alamatBmn(child.props.to) || punyaMenuBmn(child.props.children))
  );

/** Menu di luar BMN nonaktif pada mode demo. Grup tetap aktif bila memuat menu BMN. */
export const menuNonaktif = ({ to, children }) =>
  IS_BMN_DEMO && !(children ? punyaMenuBmn(children) : alamatBmn(to));

/** Menu abu-abu: bukan tautan dan tidak dapat difokus, sehingga tidak bisa dibuka dengan cara apa pun. */
export const MenuNonaktif = ({ icon, label, isCollapsed, grup }) => {
  if (isCollapsed) {
    return (
      <div className="relative group/mini flex justify-center py-0.5" title={PESAN_NONAKTIF}>
        <span role="link" aria-disabled="true" aria-label={label} className="flex size-10 items-center justify-center rounded-xl text-slate-600 cursor-not-allowed select-none">
          <span className="material-symbols-outlined text-xl" aria-hidden="true">{icon}</span>
        </span>
      </div>
    );
  }
  return (
    <span role="link" aria-disabled="true" title={PESAN_NONAKTIF} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500 cursor-not-allowed select-none">
      <span className="material-symbols-outlined text-slate-600" aria-hidden="true">{icon}</span>
      <span className="flex-1 text-sm font-medium">{label}</span>
      {grup && <span className="material-symbols-outlined text-lg text-slate-600" aria-hidden="true">expand_more</span>}
    </span>
  );
};

export const SubMenuNonaktif = ({ label }) => (
  <span role="link" aria-disabled="true" title={PESAN_NONAKTIF} className="block rounded-md px-3 py-2 text-sm text-slate-500 cursor-not-allowed select-none">
    {label}
  </span>
);
