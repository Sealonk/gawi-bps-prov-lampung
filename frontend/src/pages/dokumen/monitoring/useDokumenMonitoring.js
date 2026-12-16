import { useState, useEffect, useCallback, useMemo } from 'react';
import { getDokumenMonitoring } from '../../../services/dokumenService';
import useFilterTahunOptions from '../../../hooks/useFilterTahunOptions';
import { useSatkerLookup } from '../../../hooks/useMasterLookups';
import { useTheme } from '../../../contexts/ThemeContext';
import { 
  JENIS_LABELS, 
  STATUS_LABELS, 
  MONTHS, 
  HEATMAP_COLOR_THEMES 
} from './monitoringConstants';

/**
 * Custom Hook useDokumenMonitoring
 * Mengelola pemanggilan API monitoring, data chart (heatmap & bar), filter, dan paginasi tabel
 */
export const useDokumenMonitoring = () => {
  const { colorTheme, mode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [filterTahun, setFilterTahun] = useState(new Date().getFullYear());
  const [filterBulan, setFilterBulan] = useState('');
  const [filterJenis, setFilterJenis] = useState('');
  const [filterSatker, setFilterSatker] = useState('');
  const { data: satuanKerjaList } = useSatkerLookup({ sortByKode: true });
  const { yearOptions } = useFilterTahunOptions();
  const [chartType, setChartType] = useState('line');
  const [chartData, setChartData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [months, setMonths] = useState([]);
  const [dokumens, setDokumens] = useState([]);

  // Table pagination
  const [tablePage, setTablePage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    const current = String(filterTahun || '').trim();
    if (current && yearOptions.includes(current)) return;
    const fallback = yearOptions[yearOptions.length - 1];
    setFilterTahun(parseInt(fallback, 10));
  }, [yearOptions, filterTahun]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { tahun: filterTahun };
      if (filterBulan) params.bulan = filterBulan;
      if (filterSatker) params.satuan_kerja_kode = filterSatker;
      const res = await getDokumenMonitoring(params);
      setChartType(res.data?.chart_type || 'line');
      setChartData(res.data?.chart || {});
      setCategories(res.data?.categories || []);
      setStatuses(res.data?.statuses || []);
      setMonths(res.data?.months || []);
      setDokumens(res.data?.dokumens || []);
      setTablePage(1);
    } catch (error) {
      console.error('Gagal mengambil data monitoring:', error);
    } finally {
      setLoading(false);
    }
  }, [filterTahun, filterBulan, filterSatker]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const chartConfig = useMemo(() => {
    if (chartType === 'line') {
      const series = categories.map((jenis) => ({
        name: JENIS_LABELS[jenis] || jenis,
        data: months.map((month, idx) => ({
          x: month,
          y: chartData?.[jenis]?.[idx] || 0,
        })),
      }));

      const isDark = mode === 'dark';
      const themeKey = colorTheme || 'blue';
      const currentPalette = HEATMAP_COLOR_THEMES[themeKey] || HEATMAP_COLOR_THEMES.blue;
      const emptyCellColor = isDark ? currentPalette.emptyDark : currentPalette.emptyLight;

      const options = {
        chart: {
          type: 'heatmap',
          toolbar: { show: false },
          fontFamily: 'Inter, sans-serif',
        },
        plotOptions: {
          heatmap: {
            shadeIntensity: 0.5,
            strokeWidth: 2,
            strokeColors: currentPalette.stroke,
            colorScale: {
              ranges: [
                { from: 0, to: 0, color: emptyCellColor, name: 'Kosong' },
                ...currentPalette.ranges
              ],
            },
          },
        },
        xaxis: {
          labels: {
            style: {
              fontSize: '12px',
              colors: isDark ? '#94a3b8' : '#64748b'
            }
          },
        },
        yaxis: {
          labels: {
            style: {
              fontSize: '11px',
              colors: isDark ? '#94a3b8' : '#64748b'
            },
            maxWidth: 120,
          },
        },
        legend: {
          position: 'bottom',
          fontSize: '11px',
          labels: {
            colors: isDark ? '#cbd5e1' : '#475569',
          }
        },
        tooltip: {
          theme: isDark ? 'dark' : 'light',
          y: { formatter: (val) => val + ' arsip' },
        },
        dataLabels: {
          enabled: true,
          style: {
            fontSize: '11px',
            colors: [isDark ? '#f8fafc' : '#1f2937'],
          },
          formatter: (val) => val > 0 ? val : '',
        },
      };

      return { options, series };
    } else {
      const series = statuses.map((status) => ({
        name: STATUS_LABELS[status] || status,
        data: categories.map((jenis) => chartData?.[jenis]?.[status] || 0),
      }));

      const options = {
        chart: {
          type: 'bar',
          toolbar: { show: false },
          fontFamily: 'Inter, sans-serif',
          stacked: true,
        },
        plotOptions: {
          bar: {
            horizontal: false,
            columnWidth: '60%',
            borderRadius: 4,
            borderRadiusApplication: 'end',
          },
        },
        stroke: {
          show: false,
        },
        xaxis: {
          categories: categories.map((jenis) => JENIS_LABELS[jenis] || jenis),
          labels: {
            style: { fontSize: '11px' },
            rotate: -45,
          },
        },
        yaxis: {
          min: 0,
          forceNiceScale: true,
          labels: {
            formatter: (val) => Math.round(val),
            style: { fontSize: '12px' },
          },
        },
        colors: ['#9ca3af', '#3b82f6', '#eab308', '#22c55e', '#ef4444'],
        fill: {
          opacity: 1,
        },
        legend: {
          position: 'bottom',
          fontSize: '12px',
        },
        tooltip: {
          shared: true,
          intersect: false,
        },
        grid: {
          borderColor: '#e5e7eb',
        },
        dataLabels: {
          enabled: true,
          style: {
            fontSize: '11px',
            colors: ['#ffffff'],
          },
          formatter: function (val) {
            const v = typeof val === 'object' ? val : { value: val };
            return v && v.value > 0 ? v.value : '';
          },
        },
      };

      return { options, series };
    }
  }, [chartType, categories, months, statuses, chartData, colorTheme, mode]);

  const filteredDokumens = useMemo(() => {
    return filterJenis
      ? dokumens.filter(d => d.jenis === filterJenis)
      : dokumens;
  }, [dokumens, filterJenis]);

  const totalPages = Math.ceil(filteredDokumens.length / perPage);
  const paginatedDokumens = useMemo(() => {
    return filteredDokumens.slice((tablePage - 1) * perPage, tablePage * perPage);
  }, [filteredDokumens, tablePage, perPage]);

  const bulanLabel = filterBulan ? MONTHS.find(m => m.value === filterBulan)?.label : 'Semua Bulan';
  const chartTitle = chartType === 'line'
    ? `Peta Sebaran Arsip per Bulan - ${filterTahun}`
    : `Arsip per Kategori - ${bulanLabel} ${filterTahun}`;

  return {
    colorTheme,
    mode,
    loading,
    filterTahun,
    setFilterTahun,
    filterBulan,
    setFilterBulan,
    filterJenis,
    setFilterJenis,
    filterSatker,
    setFilterSatker,
    satuanKerjaList,
    yearOptions,
    chartType,
    categories,
    chartOptions: chartConfig.options,
    chartSeries: chartConfig.series,
    chartTitle,
    filteredDokumens,
    paginatedDokumens,
    tablePage,
    setTablePage,
    totalPages,
    perPage,
    fetchData
  };
};
