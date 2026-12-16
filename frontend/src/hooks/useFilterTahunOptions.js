import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/axios';
import { normalizeYearOptions } from '../lib/dateUtils';

const FILTER_TAHUN_KEY = 'FILTER_TAHUN';
export const filterTahunQueryKey = ['master', 'configs', FILTER_TAHUN_KEY];
const EMPTY_YEARS = [];

const useFilterTahunOptions = ({ satuanKerjaKode } = {}) => {
  const fallbackYears = useMemo(() => [String(new Date().getFullYear())], []);
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: [...filterTahunQueryKey, satuanKerjaKode || null],
    queryFn: async ({ signal }) => {
      const params = satuanKerjaKode ? { satuan_kerja_kode: satuanKerjaKode } : {};
      const response = await api.get(`/master/configs/by-key/${FILTER_TAHUN_KEY}`, { params, signal });
      return normalizeYearOptions(response?.data?.data?.value, fallbackYears);
    },
    staleTime: 10 * 60 * 1000,
  });

  return { yearOptions: error ? fallbackYears : data ?? EMPTY_YEARS, loading: isFetching, error, reload: refetch };
};

export default useFilterTahunOptions;
