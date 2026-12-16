import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { lookupSatuanKerja } from '../services/satuanKerjaService';
import { lookupTimKerja } from '../services/timKerjaService';
import { lookupPegawai } from '../services/pegawaiService';
import { lookupMitra } from '../services/mitraService';
import { lookupStakeholder } from '../services/stakeholderService';
import { lookupPOK } from '../services/pokService';

const LOOKUP_STALE_TIME = 10 * 60 * 1000;
const LOOKUP_GC_TIME = 30 * 60 * 1000;

/**
 * Kunci cache terpusat untuk lookup data master di TanStack Query.
 * Digunakan saat query maupun invalidasi cache pasca-mutasi.
 */
export const MASTER_LOOKUP_KEYS = {
  satker: ['lookup-satuan-kerja'],
  timKerja: (satkerKode = '') => ['lookup-tim-kerja', String(satkerKode || '')],
  pegawai: ['lookup-pegawai'],
  mitra: ['lookup-mitra'],
  stakeholder: ['lookup-stakeholder'],
  pok: (tahun = '', satkerId = '') => ['lookup-pok', String(tahun || ''), String(satkerId || '')],
  filterTahun: (satkerKode = '') => ['filter-tahun-options', String(satkerKode || '')]
};

/**
 * Mengekstrak array item secara aman dari berbagai variasi payload API lookup.
 */
const extractListPayload = (res) => {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

/**
 * Hook cache TanStack Query untuk daftar Satuan Kerja aktif.
 */
export const useSatkerLookup = ({ enabled = true, sortByKode = false } = {}) => {
  const query = useQuery({
    queryKey: MASTER_LOOKUP_KEYS.satker,
    queryFn: async () => {
      const res = await lookupSatuanKerja({ per_page: 1000, active_only: 1 });
      return extractListPayload(res);
    },
    enabled,
    staleTime: LOOKUP_STALE_TIME,
    gcTime: LOOKUP_GC_TIME
  });

  const data = useMemo(() => {
    const raw = query.data || [];
    if (!sortByKode) return raw;
    return [...raw].sort((a, b) =>
      String(a.kode || '').localeCompare(String(b.kode || ''), undefined, { numeric: true })
    );
  }, [query.data, sortByKode]);

  const options = useMemo(
    () =>
      data
        .map((item) => {
          const kode =
            item.kode ||
            item.kode_satuan_kerja ||
            item.kode_satker ||
            item.id ||
            item.value ||
            item.satuan_kerja_kode ||
            '';
          const nama = item.nama || item.nama_satuan_kerja || item.satuan_kerja_nama || '';
          return { value: String(kode), label: `[${kode}] ${nama}`.trim() };
        })
        .filter((opt) => opt.value && opt.label),
    [data]
  );

  return {
    data,
    options,
    isLoading: query.isLoading,
    refetch: query.refetch
  };
};

/**
 * Hook cache TanStack Query untuk daftar Tim Kerja aktif.
 */
export const useTimKerjaLookup = ({ satkerKode = '', enabled = true } = {}) => {
  const query = useQuery({
    queryKey: MASTER_LOOKUP_KEYS.timKerja(satkerKode),
    queryFn: async () => {
      const params = { per_page: 1000, active_only: 1 };
      if (satkerKode) params.satuan_kerja_kode = satkerKode;
      const res = await lookupTimKerja(params);
      return extractListPayload(res);
    },
    enabled,
    staleTime: LOOKUP_STALE_TIME,
    gcTime: LOOKUP_GC_TIME
  });

  return {
    data: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch
  };
};

/**
 * Hook cache TanStack Query untuk daftar Pegawai aktif bervolume besar.
 */
export const usePegawaiLookup = ({ enabled = true } = {}) => {
  const query = useQuery({
    queryKey: MASTER_LOOKUP_KEYS.pegawai,
    queryFn: async () => {
      const res = await lookupPegawai({ per_page: 5000, active_only: 1 });
      return extractListPayload(res);
    },
    enabled,
    staleTime: LOOKUP_STALE_TIME,
    gcTime: LOOKUP_GC_TIME
  });

  const options = useMemo(
    () =>
      (query.data || [])
        .map((p) => {
          const nip = p.nip_baru || p.nip || p.nipBaru || '';
          const nama = p.nama_gelar || p.nama || p.name || '';
          return { ...p, nip_baru: nip, label: nip && nama ? `[${nip}] ${nama}` : nama || nip || '' };
        })
        .filter((p) => p.nip_baru),
    [query.data]
  );

  return {
    data: query.data || [],
    options,
    isLoading: query.isLoading,
    refetch: query.refetch
  };
};

/**
 * Hook cache TanStack Query untuk daftar Mitra aktif bervolume besar.
 */
export const useMitraLookup = ({ enabled = true } = {}) => {
  const query = useQuery({
    queryKey: MASTER_LOOKUP_KEYS.mitra,
    queryFn: async () => {
      const res = await lookupMitra({ per_page: 5000, active_only: 1 });
      return extractListPayload(res);
    },
    enabled,
    staleTime: LOOKUP_STALE_TIME,
    gcTime: LOOKUP_GC_TIME
  });

  const options = useMemo(
    () =>
      (query.data || [])
        .map((m) => {
          const nikNip = m.nik_nip || m.nikNip || '';
          const nama = m.nama || m.name || '';
          return { ...m, nik_nip: nikNip, label: nikNip && nama ? `[${nikNip}] ${nama}` : nama || nikNip || '' };
        })
        .filter((m) => m.nik_nip),
    [query.data]
  );

  return {
    data: query.data || [],
    options,
    isLoading: query.isLoading,
    refetch: query.refetch
  };
};

/**
 * Hook cache TanStack Query untuk daftar Stakeholder aktif.
 */
export const useStakeholderLookup = ({ enabled = true } = {}) => {
  const query = useQuery({
    queryKey: MASTER_LOOKUP_KEYS.stakeholder,
    queryFn: async () => {
      const res = await lookupStakeholder({ per_page: 5000, active_only: 1 });
      return extractListPayload(res);
    },
    enabled,
    staleTime: LOOKUP_STALE_TIME,
    gcTime: LOOKUP_GC_TIME
  });

  const options = useMemo(
    () =>
      (query.data || [])
        .map((s) => {
          const id = s.id != null ? String(s.id) : '';
          const nama = s.nama_gelar || s.nama || '';
          const instansi = s.nama_instansi ? ` - ${s.nama_instansi}` : '';
          const nipPrefix = s.nip ? `[${s.nip}] ` : '';
          return {
            ...s,
            id,
            label: `${nipPrefix}${nama}${instansi}`.trim()
          };
        })
        .filter((s) => s.id),
    [query.data]
  );

  return {
    data: query.data || [],
    options,
    isLoading: query.isLoading,
    refetch: query.refetch
  };
};

/**
 * Hook cache TanStack Query untuk lookup POK per tahun anggaran & satuan kerja.
 * Berbagi queryKey dengan useBudgetData agar cache dipakai lintas halaman.
 */
export const usePokLookup = ({ tahun, satkerId, enabled = true } = {}) => {
  const isReady = Boolean(enabled && tahun && satkerId);

  const query = useQuery({
    queryKey: MASTER_LOOKUP_KEYS.pok(tahun, satkerId),
    queryFn: async () => {
      const response = await lookupPOK({
        tahun_anggaran: tahun,
        satuan_kerja_kode: satkerId,
        per_page: 1000
      });
      return extractListPayload(response);
    },
    enabled: isReady,
    staleTime: LOOKUP_STALE_TIME,
    gcTime: LOOKUP_GC_TIME
  });

  return {
    data: isReady ? query.data || [] : [],
    isLoading: isReady ? query.isLoading : false,
    refetch: query.refetch
  };
};
