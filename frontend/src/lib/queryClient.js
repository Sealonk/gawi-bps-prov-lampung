import { QueryClient } from '@tanstack/react-query';

/**
 * Konfigurasi Global TanStack Query (React Query)
 * Menyediakan caching layer di frontend agar data master & list bervolume besar
 * tidak membebani server dengan request berulang saat perpindahan tab/halaman.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data dianggap segar selama 5 menit untuk mencegah refetching berlebihan
      staleTime: 5 * 60 * 1000,
      // Data disimpan dalam memory cache selama 15 menit
      gcTime: 15 * 60 * 1000,
      // Hindari refetch otomatis saat kursor jendela browser kembali fokus
      refetchOnWindowFocus: false,
      // Retry gagal maksimal 1 kali
      retry: 1,
    },
  },
});
