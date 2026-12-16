import { useState, useEffect, useCallback, useMemo } from 'react';
import { getMonitoringMatriks } from '../../../../services/perjalananDinasService';
import { getSatuanKerja } from '../../../../services/satuanKerjaService';
import { getTimKerja } from '../../../../services/timKerjaService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { useMatriksDetail } from './useMatriksDetail';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];

/**
 * Custom Hook untuk mengelola data & filter Matriks Monitoring Perjalanan Dinas.
 * Detail klik sel matriks didelegasikan ke useMatriksDetail.
 */
export const useMatriks = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('pegawai');
  const [data, setData] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);
  const [asOf, setAsOf] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, lastPage: 1 });
  const [filters, setFilters] = useState({
    tahun: String(new Date().getFullYear()),
    satuan_kerja_kode: '',
    tim_kerja_id: '',
    pembebanan: ''
  });
  const { yearOptions } = useFilterTahunOptions();
  const [search, setSearch] = useState('');
  const [satkerOptions, setSatkerOptions] = useState([]);
  const [timKerjaOptions, setTimKerjaOptions] = useState([]);
  const months = useMemo(() => MONTHS_SHORT, []);

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilters((prev) => {
      const p = String(prev?.tahun || '').trim();
      return !p || yearOptions.includes(p) ? prev : { ...prev, tahun: yearOptions[yearOptions.length - 1] };
    });
  }, [yearOptions]);

  useEffect(() => {
    const fetchSatkerOptions = async () => {
      try {
        const satkerRes = await getSatuanKerja({ limit: 1000 });
        const payload = satkerRes.data || satkerRes;
        setSatkerOptions(Array.isArray(payload) ? payload : payload.data || []);

        if (user && !checkRole(user, ANY_ADMIN_ROLES)) {
          const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
          if (userSatkerId) setFilters((prev) => ({ ...prev, satuan_kerja_kode: userSatkerId }));
        }
      } catch (error) {
        console.error('Gagal memuat opsi satuan kerja:', error);
      }
    };
    if (user) fetchSatkerOptions();
  }, [user]);

  useEffect(() => {
    const fetchTimKerjaOptions = async () => {
      try {
        const resolvedSatkerId = filters.satuan_kerja_kode || user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
        const params = { limit: 1000, ...(resolvedSatkerId ? { satuan_kerja_kode: resolvedSatkerId } : {}) };
        const timRes = await getTimKerja(params);
        const payload = timRes.data || timRes;
        const timList = Array.isArray(payload) ? payload : payload.data || [];
        setTimKerjaOptions(
          [...timList].sort((a, b) => String(a.kode || '').localeCompare(String(b.kode || ''), 'id', { numeric: true }))
        );
      } catch (error) {
        console.error('Gagal memuat opsi tim kerja:', error);
        setTimKerjaOptions([]);
      }
    };
    if (user) fetchTimKerjaOptions();
  }, [user, filters.satuan_kerja_kode]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [activeTab, filters, search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const isSatker = activeTab === 'satker';
      const response = await getMonitoringMatriks({
        page: isSatker ? 1 : pagination.page,
        limit: isSatker ? 1000 : pagination.limit,
        year: filters.tahun,
        type: activeTab,
        satuan_kerja_kode: filters.satuan_kerja_kode,
        tim_kerja_id: filters.tim_kerja_id,
        pembebanan: filters.pembebanan,
        search: search || undefined
      });
      setAsOf(response?.meta?.as_of || '');

      if (!response?.data) {
        setData([]);
        setTotals({});
        setPagination((prev) => ({ ...prev, total: 0, lastPage: 1 }));
        return;
      }

      const resultData = response.data;
      const listData = Array.isArray(resultData.data) ? resultData.data : [];
      let pageTotals = null;

      if (isSatker) {
        listData.sort((a, b) => String(a.kode || '').localeCompare(String(b.kode || '')));
        const pageSize = 20;
        const startIdx = (pagination.page - 1) * pageSize;
        const paginatedData = listData.slice(startIdx, startIdx + pageSize);

        pageTotals = { all: 0 };
        for (let i = 1; i <= 12; i++) pageTotals[i] = 0;
        paginatedData.forEach((item) => {
          for (let i = 1; i <= 12; i++) pageTotals[i] += item.monthly?.[i] || 0;
          pageTotals.all += item.total || 0;
        });

        setData(paginatedData);
        setPagination((prev) => ({
          ...prev,
          total: listData.length,
          limit: pageSize,
          lastPage: Math.ceil(listData.length / pageSize)
        }));
      } else {
        setData(listData);
        setPagination((prev) => ({
          ...prev,
          total: resultData.total || 0,
          lastPage: resultData.last_page || 1
        }));
      }

      let finalTotals = {};
      if (resultData.footer_all) {
        finalTotals = { ...(resultData.footer_all.monthly || {}), all: resultData.footer_all.total || 0 };
      } else if (!isSatker && resultData.footer) {
        finalTotals = { ...(resultData.footer.monthly || {}), all: resultData.footer.total || 0 };
      } else if (isSatker && pageTotals) {
        finalTotals = pageTotals;
      }
      setTotals(finalTotals);
    } catch (error) {
      console.error('Gagal memuat data matriks:', error);
      setData([]);
      setTotals({});
      if (error.response?.status === 404) {
        setPagination((prev) => ({ ...prev, total: 0, lastPage: 1 }));
      }
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters, search, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const detailState = useMatriksDetail({ activeTab, filters, totals, months });

  return {
    activeTab,
    setActiveTab,
    data,
    totals,
    loading,
    asOf,
    pagination,
    setPagination,
    filters,
    setFilters,
    yearOptions,
    search,
    setSearch,
    satkerOptions,
    timKerjaOptions,
    months,
    fetchData,
    ...detailState
  };
};
