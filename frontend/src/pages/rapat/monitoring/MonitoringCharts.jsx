import React from 'react';
import { BarChart3 } from 'lucide-react';
import Chart from 'react-apexcharts';
import Card from '../../../components/ui/Card';
import { COLORS, MONTHS } from './useRapatMonitoring';

/**
 * Komponen Grafik Visualisasi Rapat
 * Menampilkan Line Chart total rapat berkala dan Pie Chart per jenis rapat
 */
const MonitoringCharts = ({
  chartData,
  period,
  filterBulan,
}) => {
  const periodLabel = period === 'daily' ? 'per Hari' : period === 'weekly' ? 'per Pekan' : 'per Bulan';
  const bulanLabel = filterBulan === 'all' ? '' : ' - ' + MONTHS.find((m) => m.value === filterBulan)?.label;

  const pieLabels = ['Online', 'Offline', 'Hybrid'];
  const pieValues = [
    (chartData?.by_jenis?.online || []).reduce((a, b) => a + b, 0),
    (chartData?.by_jenis?.offline || []).reduce((a, b) => a + b, 0),
    (chartData?.by_jenis?.hybrid || []).reduce((a, b) => a + b, 0)
  ];

  const lineChartOptions = {
    chart: {
      type: 'line',
      toolbar: { show: false },
      fontFamily: 'Inter, sans-serif'
    },
    xaxis: {
      categories: chartData?.labels || [],
      labels: { style: { fontSize: '12px' } }
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      labels: {
        formatter: (val) => Math.round(val),
        style: { fontSize: '12px' }
      }
    },
    stroke: { curve: 'smooth', width: 3 },
    markers: { size: 5 },
    colors: ['#6366f1'],
    tooltip: { y: { formatter: (val) => val + ' rapat' } },
    grid: { borderColor: '#e5e7eb' }
  };

  const lineChartSeries = [{
    name: 'Total Rapat',
    data: chartData?.totals || []
  }];

  const pieChartOptions = {
    chart: {
      type: 'pie',
      fontFamily: 'Inter, sans-serif'
    },
    labels: pieLabels,
    colors: [COLORS.online, COLORS.offline, COLORS.hybrid],
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    tooltip: {
      y: {
        formatter: (val) => val + ' rapat'
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => Math.round(val) + '%'
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Line Chart */}
      <Card className="lg:col-span-8 p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={18} className="text-indigo-500" />
          <h3 className="font-semibold text-gray-900 dark:text-white">
            Jumlah Rapat {periodLabel}{bulanLabel}
          </h3>
        </div>
        {chartData ? (
          <Chart
            options={lineChartOptions}
            series={lineChartSeries}
            type="line"
            height={300}
          />
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400">
            Tidak ada data
          </div>
        )}
      </Card>

      {/* Pie Chart */}
      <Card className="lg:col-span-4 p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={18} className="text-amber-500" />
          <h3 className="font-semibold text-gray-900 dark:text-white">Distribusi Jenis Rapat</h3>
        </div>
        {chartData ? (
          <Chart
            options={pieChartOptions}
            series={pieValues}
            type="pie"
            height={300}
          />
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400">
            Tidak ada data
          </div>
        )}
      </Card>
    </div>
  );
};

export default MonitoringCharts;
