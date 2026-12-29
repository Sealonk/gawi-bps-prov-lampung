import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERAN, punyaIzin } from '../../../../constants/bmn';
import { BMN_ADMIN_ROLES, BMN_TI_ROLES, SUPERADMIN_ROLES } from '../../../../constants/roles';
import { useAuth } from '../../../../contexts/AuthContext';
import { showAlert } from '../../../../lib/sweetalert';
import { pesanGalat } from '../../../../services/bmn/bmnApi';
import { checkRole } from '../../../../utils/roleHelper';

const SATKER_PROVINSI = '1800';

/**
 * Identitas dan izin pengguna pada modul BMN, diturunkan dari role login.
 * Superadmin merangkap Admin TI dan Admin BMN; tampilan utamanya mengikuti Admin BMN.
 *
 * @returns {{peran: string, profil: {nama: string, nip: string, satker: string}, lintasSatker: boolean, bisa: (izin: string) => boolean}}
 */
export const useBmnPeran = () => {
  const user = useAuth()?.user ?? null;
  return useMemo(() => {
    const daftarPeran = [
      ...(checkRole(user, BMN_ADMIN_ROLES) ? [PERAN.ADMIN_BMN] : []),
      ...(checkRole(user, BMN_TI_ROLES) ? [PERAN.ADMIN_TI] : []),
      PERAN.PEGAWAI,
    ];
    const satker = user?.pegawai?.satuan_kerja_kode ?? user?.satuan_kerja_kode ?? '';
    return {
      peran: daftarPeran[0],
      profil: {
        nama: user?.pegawai?.nama || user?.username || user?.email || '',
        nip: user?.pegawai?.nip_baru ?? '',
        satker: satker || SATKER_PROVINSI,
      },
      // Sama dengan `HasSatkerScope` di backend: superadmin dan BPS Provinsi melihat semua satker
      lintasSatker: checkRole(user, SUPERADMIN_ROLES) || satker === SATKER_PROVINSI,
      bisa: (izin) => punyaIzin(daftarPeran, izin),
    };
  }, [user]);
};

/** `useQuery` dengan aturan cache modul BMN. Kunci per pengguna, jadi data tidak terbawa saat berganti akun. */
export const useBmnQuery = (key, queryFn, options = {}) => {
  const pengguna = useAuth()?.user?.id ?? 'publik';
  return useQuery({
    queryKey: ['bmn', pengguna, ...key],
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
      // Aksi BMN juga mengubah notifikasi di header
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'notifications'] });
      await queryClient.invalidateQueries({ queryKey: ['bmn'] });
      onSuccess?.(res.data);
      if (pesan) showAlert.success(res.message);
      return true;
    } catch (error) {
      showAlert.error(pesanGalat(error));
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
