import { useState, useEffect, useCallback, useMemo } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
  getRekapitulasiByPegawai,
  exportRekapitulasiByPegawai
} from '../../../../services/perjalananDinasService';
import useDataTable from '../../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { useSatkerLookup } from '../../../../hooks/useMasterLookups';
import { useRekapPegawaiDetail } from './useRekapPegawaiDetail';

export const monthColumns = [
  { key: 1, label: 'Jan' }, { key: 2, label: 'Feb' }, { key: 3, label: 'Mar' },
  { key: 4, label: 'Apr' }, { key: 5, label: 'Mei' }, { key: 6, label: 'Jun' },
  { key: 7, label: 'Jul' }, { key: 8, label: 'Agu' }, { key: 9, label: 'Sep' },
  { key: 10, label: 'Okt' }, { key: 11, label: 'Nov' }, { key: 12, label: 'Des' }
];

export const bulanNamaLengkap = {
  1: 'Januari', 2: 'Februari', 3: 'Maret', 4: 'April',
  5: 'Mei', 6: 'Juni', 7: 'Juli', 8: 'Agustus',
  9: 'September', 10: 'Oktober', 11: 'November', 12: 'Desember'
};

/**
 * Custom Hook untuk mengelola data rekapitulasi perjalanan dinas per pegawai.
 * Logika modal detail bulanan didelegasikan ke useRekapPegawaiDetail.
 */
export const useRekapPegawai = () => {
  const currentYear = new Date().getFullYear().toString();
  const { yearOptions } = useFilterTahunOptions();
  const [filters, setFilters] = useState({ satuan_kerja_kode: '', tahun: currentYear });
  const { options: satkerOptions } = useSatkerLookup();
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilters((prev) =>
      !prev.tahun || !yearOptions.includes(String(prev.tahun))
        ? { ...prev, tahun: yearOptions[yearOptions.length - 1] }
        : prev
    );
  }, [yearOptions]);

  const fetchService = useCallback(
    async (params) => {
      const response = await getRekapitulasiByPegawai({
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
        data: { data: items, total, last_page: lastPage, summary: payload.summary || payload.data?.summary }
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
    initialPagination: { limit: 10 },
    filterParams: filters
  });

  const summary = useMemo(() => {
    const payload = rawResponse?.data || rawResponse || {};
    const serverSummary = payload.summary || payload.data?.summary;

    if (serverSummary && typeof serverSummary === 'object') {
      return {
        total_biaya: Number(serverSummary.total_biaya) || 0,
        total_per_bulan:
          serverSummary.total_per_bulan && typeof serverSummary.total_per_bulan === 'object'
            ? serverSummary.total_per_bulan
            : {}
      };
    }

    const total = items.reduce((sum, item) => sum + Number(item.total_biaya || 0), 0);
    const perBulan = {};
    items.forEach((item) => {
      const bulanObj = item.bulan && typeof item.bulan === 'object' ? item.bulan : {};
      monthColumns.forEach((col) => {
        perBulan[col.key] = (perBulan[col.key] || 0) + Number(bulanObj[col.key] || 0);
      });
    });

    return { total_biaya: total, total_per_bulan: perBulan };
  }, [rawResponse, items]);

  const totalPerBulan = useMemo(() => {
    const base = {};
    monthColumns.forEach((col) => {
      const src = summary.total_per_bulan || {};
      const raw = Object.prototype.hasOwnProperty.call(src, String(col.key))
        ? src[String(col.key)]
        : Object.prototype.hasOwnProperty.call(src, col.key)
        ? src[col.key]
        : 0;
      base[col.key] = Number(raw || 0);
    });
    return base;
  }, [summary]);

  const handleExport = async () => {
    if (exportLoading) return;
    setExportLoading(true);
    try {
      const response = await exportRekapitulasiByPegawai({
        tahun: filters.tahun || undefined,
        satuan_kerja_kode: filters.satuan_kerja_kode || undefined
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Rekap_Pegawai_${filters.tahun || currentYear}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showAlert.success('Data rekap by pegawai berhasil diexport');
    } catch (error) {
      console.error('Gagal ekspor rekap pegawai:', error);
      showAlert.error({
        title: 'Gagal Export',
        description: 'Terjadi kesalahan saat melakukan export rekap by pegawai.'
      });
    } finally {
      setExportLoading(false);
    }
  };

  const detailState = useRekapPegawaiDetail(filters);

  return {
    filters,
    setFilters,
    yearOptions,
    satkerOptions,
    exportLoading,
    handleExport,
    items,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    summary,
    totalPerBulan,
    ...detailState
  };
};

export default useRekapPegawai;
