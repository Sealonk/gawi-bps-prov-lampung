/**
 * Penanda mode demo BMN: halaman BMN dapat dibuka tanpa login dan tanpa backend.
 *
 * Aktif lewat salah satu dari dua cara:
 * 1. Komputer sendiri: `npm run dev` dengan `VITE_BMN_DEMO_MODE=true` di `.env.local`.
 *    `.env.local` juga dibaca `vite build`, jadi syarat DEV mencegah build biasa melewati login.
 * 2. Deploy preview (Vercel): `VITE_BMN_PREVIEW_DEPLOY=true`, berlaku juga pada hasil build.
 *
 * PERINGATAN: `VITE_BMN_PREVIEW_DEPLOY` mematikan login untuk seluruh aplikasi. Isi hanya di
 * dashboard Vercel, khusus branch demo ini. JANGAN PERNAH diaktifkan di produksi atau branch main.
 * `vite.config.js` menggagalkan build bila flag ini aktif pada branch main.
 */
export const IS_BMN_DEMO =
  (Boolean(import.meta.env?.DEV) && import.meta.env?.VITE_BMN_DEMO_MODE === 'true') ||
  import.meta.env?.VITE_BMN_PREVIEW_DEPLOY === 'true';

/** Pengguna simulasi selama mode demo. Peran `admin` cukup untuk membuka route BMN. */
export const BMN_DEMO_USER = {
  id: 'bmn-demo',
  name: 'Pengguna Demo BMN',
  email: 'demo@contoh.invalid',
  roles: [{ id: 0, name: 'admin', permissions: [] }],
  permissions: [],
};
