import React from 'react';
import { AlertTriangle, Package } from 'lucide-react';
import StatCard from '../../../../components/ui/StatCard';
import { getBarangSummary } from '../../../../services/bmn/barangService';
import { SLA_HARI_KERJA } from '../../../../constants/bmnDemo';
import { useBmnQuery } from '../../shared/hooks/useBmn';
import KondisiCard from './KondisiCard';

/** Ringkasan singkat di atas tabel Monitoring. */
const MonitoringStats = ({ kondisi, onKondisi }) => {
  const { data: s } = useBmnQuery(['barang-summary'], getBarangSummary);
  const adaLewat = s?.lewat_sla > 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-5">
      <StatCard title="Total Aset" value={s?.total_barang ?? '-'} icon={<Package size={22} />} footer={s && `${s.total_tik} TIK, ${s.total_non_tik} Non-TIK`} />
      <StatCard
        title={<span className="whitespace-normal">Perlu Tindak Lanjut</span>}
        value={s?.lewat_sla ?? '-'}
        icon={<AlertTriangle size={22} />}
        iconBgClass="bg-red-100 dark:bg-red-900/40"
        iconColorClass="text-red-700 dark:text-red-300"
        footer={`Lebih dari ${SLA_HARI_KERJA} hari kerja`}
        className={adaLewat ? 'border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/40' : ''}
      />
      <KondisiCard className="sm:col-span-2 xl:col-span-3" jumlah={s?.per_kondisi} aktif={kondisi} onPilih={onKondisi} />
    </div>
  );
};

export default MonitoringStats;
