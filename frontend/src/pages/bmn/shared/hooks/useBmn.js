import { useEffect, useState, useSyncExternalStore } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPeran, subscribe } from '../../../../services/bmn/bmnDemoStore';
import { PROFIL_PERAN, punyaIzin } from '../../../../constants/bmnDemo';
import { showAlert } from '../../../../lib/sweetalert';

/** Peran simulasi yang sedang aktif beserta profil dan pengecek izinnya. */
export const useBmnPeran = () => {
  const peran = useSyncExternalStore(subscribe, getPeran);
  return { peran, profil: PROFIL_PERAN[peran], bisa: (izin) => punyaIzin(peran, izin) };
};

/** `useQuery` dengan kunci `['bmn', peran, ...]` dan aturan cache modul BMN. */
export const useBmnQuery = (key, queryFn, options = {}) => {
  const { peran } = useBmnPeran();
  return useQuery({
    queryKey: ['bmn', peran, ...key],
    queryFn: async () => (await queryFn()).data,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  });
};

/**
 * Menjalankan perubahan data, menyegarkan seluruh cache BMN, lalu menampilkan hasilnya.
 * `jalankan` mengembalikan true bila berhasil. Kesalahan per field ada di `errors`.
 */
export const useBmnAksi = (mutationFn, { onSuccess, pesan = true } = {}) => {
  const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn });

  const jalankan = async (variables) => {
    try {
      const res = await mutation.mutateAsync(variables);
      await queryClient.invalidateQueries({ queryKey: ['bmn'] });
      onSuccess?.(res.data);
      if (pesan) showAlert.success(res.message);
      return true;
    } catch (error) {
      showAlert.error(error.response?.data?.message ?? 'Terjadi kesalahan. Silakan coba lagi.');
      return false;
    }
  };

  return { jalankan, proses: mutation.isPending, errors: mutation.error?.response?.data?.errors ?? {} };
};

export const useDebounce = (value, delay = 350) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

/** State pencarian, filter, dan halaman untuk tabel. Filter berubah = kembali ke halaman 1. */
export const useTabel = (filterAwal = {}, perPage = 10) => {
  const [search, setSearchState] = useState('');
  const [filter, setFilterState] = useState(filterAwal);
  const [page, setPage] = useState(1);
  const cari = useDebounce(search);

  return {
    search,
    filter,
    page,
    setPage,
    setSearch: (value) => { setSearchState(value); setPage(1); },
    setFilter: (ubahan) => { setFilterState((lama) => ({ ...lama, ...ubahan })); setPage(1); },
    params: { ...filter, search: cari, page, per_page: perPage },
  };
};
