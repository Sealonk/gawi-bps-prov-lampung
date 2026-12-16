import { useState, useEffect, useCallback } from 'react';
import { getRekapitulasiByAkun } from '../../../../services/perjalananDinasService';
import useDataTable from '../../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';
import { useRekapAkunPokOptions } from './useRekapAkunPokOptions';
import { useRekapAkunFiles } from './useRekapAkunFiles';

/**
 * Custom Hook Orkestrator untuk mengelola data Rekapitulasi Perjalanan Dinas per Akun.
 * Menggabungkan state filter, paginasi tabel, opsi POK berjenjang, dan aksi unduh/ekspor berkas.
 */
export const useRekapAkun = () => {
  const { user } = useAuth();
  const currentYear = new Date().getFullYear().toString();

  const [summary, setSummary] = useState({ total_biaya: 0 });
  const { yearOptions } = useFilterTahunOptions();
  const [filters, setFilters] = useState({
    satuan_kerja_kode: '',
    tahun: currentYear,
    program: '',
    kegiatan: '',
    output: '',
    sub_output: '',
    komponen: '',
    sub_komponen: '',
    kode_akun: ''
  });
  const [tempFilters, setTempFilters] = useState(filters);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const { options: satkerOptions } = useSatkerLookup({ enabled: Boolean(user) });

  // Terapkan filter Satuan Kerja bawaan untuk pengguna non-admin
  useEffect(() => {
    if (!user || checkRole(user, ANY_ADMIN_ROLES)) return;
    const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
    if (userSatkerId) {
      setFilters((prev) => ({ ...prev, satuan_kerja_kode: String(userSatkerId) }));
      setTempFilters((prev) => ({ ...prev, satuan_kerja_kode: String(userSatkerId) }));
    }
  }, [user]);

  // Sinkronkan tahun aktif dengan daftar opsi tahun yang tersedia
  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    const latestYear = yearOptions[yearOptions.length - 1];
    const normalizeYear = (prev) =>
      !prev.tahun || !yearOptions.includes(String(prev.tahun))
        ? { ...prev, tahun: latestYear }
        : prev;

    setFilters(normalizeYear);
    setTempFilters(normalizeYear);
  }, [yearOptions]);

  const fetchService = useCallback(
    async (params) => {
      const response = await getRekapitulasiByAkun({
        ...params,
        per_page: params.limit,
        ...filters
      });
      const payload = response?.data || response || {};
      let items = [];
      let total = 0;
      let lastPage = 1;

      if (Array.isArray(payload)) {
        items = payload;
        total = payload.length;
      } else if (Array.isArray(payload.data)) {
        items = payload.data;
        const pag = payload.pagination || payload.meta;
        total = pag?.total ?? payload.total ?? payload.data.length ?? 0;
        lastPage = pag?.last_page ?? payload.last_page ?? 1;
      } else if (Array.isArray(payload.items)) {
        items = payload.items;
        const pag = payload.pagination || payload.meta;
        total = pag?.total ?? payload.total ?? payload.items.length ?? 0;
        lastPage = pag?.last_page ?? payload.last_page ?? 1;
      }

      return {
        data: {
          data: items,
          total,
          last_page: lastPage,
          summary: payload.summary || payload.data?.summary
        }
      };
    },
    [filters]
  );

  const {
    data: items,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    rawResponse
  } = useDataTable({
    fetchService,
    filterParams: filters
  });

  useEffect(() => {
    if (!rawResponse) return;
    const payload = rawResponse.data || rawResponse || {};
    setSummary(payload.summary || payload.data?.summary || { total_biaya: 0 });
  }, [rawResponse]);

  const pokOptions = useRekapAkunPokOptions(isAdvancedOpen, tempFilters);
  const fileActions = useRekapAkunFiles(filters);

  const handleOpenAdvanced = () => {
    setTempFilters(filters);
    setIsAdvancedOpen(true);
  };

  const handleApplyAdvanced = () => {
    setFilters(tempFilters);
    setIsAdvancedOpen(false);
  };

  return {
    user,
    summary,
    yearOptions,
    filters,
    setFilters,
    tempFilters,
    setTempFilters,
    isAdvancedOpen,
    setIsAdvancedOpen,
    satkerOptions,
    items,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    handleOpenAdvanced,
    handleApplyAdvanced,
    ...pokOptions,
    ...fileActions
  };
};

export default useRekapAkun;
