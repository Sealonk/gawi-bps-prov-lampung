import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRapatMonitoringChart, getRapatBookings, downloadAllRapatDocuments } from '../../../services/rapatService';
import useFilterTahunOptions from '../../../hooks/useFilterTahunOptions';
import { showAlert } from '../../../lib/sweetalert';

export const COLORS = {
  online: '#3b82f6',
  offline: '#10b981',
  hybrid: '#f59e0b'
};

export const MONTHS = [
  { value: 'all', label: 'Semua' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' }
];

/**
 * Custom Hook useRapatMonitoring
 * Mengelola state grafik statistik rapat dan daftar paginasi rapat selesai
 */
export const useRapatMonitoring = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState(null);
  const [period, setPeriod] = useState('daily');
  const [filterTahun, setFilterTahun] = useState(new Date().getFullYear());
  const [filterBulan, setFilterBulan] = useState(String(new Date().getMonth() + 1));
  const { yearOptions } = useFilterTahunOptions();

  // Table state
  const [activeTab, setActiveTab] = useState('selesai');
  const [bookings, setBookings] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [tablePage, setTablePage] = useState(1);
  const [tableTotal, setTableTotal] = useState(0);
  const [tabCounts, setTabCounts] = useState({ selesai: 0, belum_selesai: 0 });
  const [downloadingId, setDownloadingId] = useState(null);
  const perPage = 10;

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    const current = String(filterTahun || '').trim();
    if (current && yearOptions.includes(current)) return;
    const fallback = yearOptions[yearOptions.length - 1];
    setFilterTahun(parseInt(fallback, 10));
  }, [yearOptions]);

  const fetchChart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRapatMonitoringChart({ tahun: filterTahun, period, bulan: filterBulan });
      setChartData(res.data);
    } catch (error) {
      console.error('Failed to fetch chart data:', error);
    } finally {
      setLoading(false);
    }
  }, [filterTahun, period, filterBulan]);

  const fetchBookings = useCallback(async () => {
    setTableLoading(true);
    try {
      const statusParam =
        activeTab === 'selesai'
          ? 'dokumentasi,selesai'
          : 'draf,menunggu_approval,disetujui,tindak_lanjut';

      const params = {
        tahun: filterTahun,
        bulan: filterBulan !== 'all' ? filterBulan : undefined,
        status: statusParam,
        per_page: perPage,
        page: tablePage,
      };
      const res = await getRapatBookings(params);
      const paginated = res.data;
      setBookings(paginated?.data || []);
      setTableTotal(paginated?.total || 0);

      const summary = res?.summary;
      if (summary) {
        const selesaiCount = Number(summary.selesai || 0) + Number(summary.dokumentasi || 0);
        const belumCount =
          Number(summary.draf || 0) +
          Number(summary.menunggu_approval || 0) +
          Number(summary.disetujui || 0) +
          Number(summary.tindak_lanjut || 0);
        setTabCounts({ selesai: selesaiCount, belum_selesai: belumCount });
      }
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    } finally {
      setTableLoading(false);
    }
  }, [filterTahun, filterBulan, activeTab, tablePage]);

  useEffect(() => {
    fetchChart();
  }, [fetchChart]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleResetFilter = () => {
    setPeriod('daily');
    setFilterTahun(new Date().getFullYear());
    setFilterBulan(String(new Date().getMonth() + 1));
    setTablePage(1);
  };

  const handleDownloadAll = async (item) => {
    if (!item?.id) return;
    setDownloadingId(item.id);
    showAlert.loading('Sedang menyiapkan berkas ZIP dokumen rapat...');
    try {
      const response = await downloadAllRapatDocuments(item.slug || item.id);

      if (response.data instanceof Blob && response.data.type === 'application/json') {
        const text = await response.data.text();
        let message = 'Gagal mengunduh dokumen';
        try {
          const json = JSON.parse(text);
          message = json.message || message;
        } catch {}
        showAlert.close();
        showAlert.error('Gagal Mengunduh', message);
        return;
      }

      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const cleanName = (item.nama_kegiatan || 'rapat')
        .replace(/[/\\?%*:|"<>]/g, '_')
        .trim();
      link.setAttribute('download', `Rapat_${cleanName}_${item.id}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 10000);

      showAlert.close();
      showAlert.success('Berhasil Mengunduh', `Semua dokumen "${item.nama_kegiatan}" berhasil diunduh dalam bentuk ZIP.`);
    } catch (error) {
      showAlert.close();
      let errorMsg = 'Gagal mengunduh dokumen rapat.';
      if (error?.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const json = JSON.parse(text);
          errorMsg = json.message || errorMsg;
        } catch {}
      } else if (error?.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error?.message) {
        errorMsg = error.message;
      }
      showAlert.error('Gagal Mengunduh', errorMsg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setTablePage(1);
  };

  return {
    navigate,
    loading,
    chartData,
    period,
    setPeriod,
    filterTahun,
    setFilterTahun,
    filterBulan,
    setFilterBulan,
    yearOptions,
    activeTab,
    tabCounts,
    handleTabChange,
    bookings,
    tableLoading,
    tablePage,
    setTablePage,
    tableTotal,
    perPage,
    downloadingId,
    fetchChart,
    fetchBookings,
    handleResetFilter,
    handleDownloadAll
  };
};
