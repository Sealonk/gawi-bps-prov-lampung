import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, new URL('.', import.meta.url).pathname, '')

  // Mode ini mematikan login, jadi tidak boleh ikut terpasang di produksi
  if (env.VITE_BMN_PREVIEW_DEPLOY === 'true' && env.VERCEL_GIT_COMMIT_REF === 'main') {
    throw new Error('VITE_BMN_PREVIEW_DEPLOY tidak boleh aktif pada branch main. Hapus variabel ini dari pengaturan deploy.')
  }

  const rawBase = env.VITE_BASE_PATH || '/'
  let normalizedBase = rawBase

  if (!normalizedBase.startsWith('/')) {
    normalizedBase = '/' + normalizedBase
  }
  if (!normalizedBase.endsWith('/')) {
    normalizedBase += '/'
  }

  return {
    base: normalizedBase,
    plugins: [
      react(),
      tailwindcss(),
    ],
    build: {
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        // Tambahkan filter ini untuk menyembunyikan warning
        onwarn(warning, warn) {
          // Jika warning-nya tentang EVAL dan berasal dari exceljs, abaikan!
          if (warning.code === 'EVAL' && warning.id?.includes('exceljs')) {
            return;
          }
          // Biarkan warning lain tetap muncul
          warn(warning);
        }
      },
    },
    server: {
      proxy: {
        // Wawai hanya mengizinkan CORS dari domainnya sendiri, jadi saat dev
        // request sinkronisasi pegawai dilewatkan lewat proxy lokal.
        // Pakai VITE_PEGAWAI_SYNC_URL=/wawai-proxy di .env untuk mengaktifkan.
        '/wawai-proxy': {
          target: 'https://wawai.statapps.dev',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/wawai-proxy/, '/api/public/pegawai'),
        },
      },
    },
    preview: {
      port: 5173,
      strictPort: true,
    },
  }
})
