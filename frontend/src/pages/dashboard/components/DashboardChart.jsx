import React from 'react';
import Chart from 'react-apexcharts';
import Card from '../../../components/ui/Card';
import Select from '../../../components/ui/Select';

/**
 * DashboardChart Component
 * 
 * Menampilkan grafik area tren bulanan Surat Tugas dan Laporan.
 */
const DashboardChart = ({ chartData, year, setYear, yearOptions = [] }) => {
  return (
    <Card className="p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Tren Surat Tugas & Laporan
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Grafik perbandingan penerbitan surat tugas dan laporan per bulan
          </p>
        </div>
        <div className="w-full sm:w-36">
          <Select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full"
          >
            {yearOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="w-full">
        <Chart
          options={chartData.options}
          series={chartData.series}
          type="area"
          height={320}
        />
      </div>
    </Card>
  );
};

export default DashboardChart;
