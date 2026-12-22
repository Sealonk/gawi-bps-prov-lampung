/**
 * Penanda mode demo BMN: halaman BMN dapat dibuka tanpa login dan tanpa backend.
 *
 * Aktif hanya bila KEDUA syarat terpenuhi:
 * 1. Aplikasi berjalan lewat `npm run dev` (`import.meta.env.DEV`). File `.env.local`
 *    juga dibaca `vite build`, jadi syarat ini mencegah build produksi melewati login.
 * 2. `VITE_BMN_DEMO_MODE=true` di `.env.local` (bawaan: false).
 */
export const IS_BMN_DEMO =
  Boolean(import.meta.env?.DEV) && import.meta.env?.VITE_BMN_DEMO_MODE === 'true';

/** Pengguna simulasi selama mode demo. Peran `admin` cukup untuk membuka route BMN. */
export const BMN_DEMO_USER = {
  id: 'bmn-demo',
  name: 'Pengguna Demo BMN',
  email: 'demo@contoh.invalid',
  roles: [{ id: 0, name: 'admin', permissions: [] }],
  permissions: [],
};
