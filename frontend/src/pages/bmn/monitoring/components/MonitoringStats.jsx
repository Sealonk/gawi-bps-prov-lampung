import React from 'react';
import { AlertTriangle, CheckCircle2, Package, Wrench, XCircle } from 'lucide-react';
import StatCard from '../../../../components/ui/StatCard';
import { getBarangSummary } from '../../../../services/bmn/barangService';
import { SLA_HARI_KERJA } from '../../../../constants/bmnDemo';
import { useBmnQuery } from '../../shared/hooks/useBmn';

const IKON_MERAH = 'bg-red-100 dark:bg-red-900/40';

/** Ringkasan singkat di atas tabel Monitoring. */
const MonitoringStats = () => {
  const { data: s } = useBmnQuery(['barang-summary'], getBarangSummary);
  const nilai = (key) => s?.[key] ?? '-';
  const adaLewat = s?.lewat_sla > 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-5">
      <StatCard title="Total Aset" value={nilai('total_barang')} icon={<Package size={22} />} footer={s && `${s.total_tik} TIK, ${s.total_non_tik} Non-TIK`} />
      <StatCard title="Baik" value={nilai('kondisi_baik')} icon={<CheckCircle2 size={22} />} iconBgClass="bg-emerald-100 dark:bg-emerald-900/40" iconColorClass="text-emerald-700 dark:text-emerald-300" />
      <StatCard title="Rusak Ringan" value={nilai('kondisi_rusak_ringan')} icon={<Wrench size={22} />} iconBgClass="bg-amber-100 dark:bg-amber-900/40" iconColorClass="text-amber-700 dark:text-amber-300" />
      <StatCard title="Rusak Berat" value={nilai('kondisi_rusak_berat')} icon={<XCircle size={22} />} iconBgClass={IKON_MERAH} iconColorClass="text-red-700 dark:text-red-300" />
      <StatCard
        title={<span className="whitespace-normal">Perlu Tindak Lanjut</span>}
        value={nilai('lewat_sla')}
        icon={<AlertTriangle size={22} />}
        iconBgClass={IKON_MERAH}
        iconColorClass="text-red-700 dark:text-red-300"
        footer={`Lebih dari ${SLA_HARI_KERJA} hari kerja`}
        className={adaLewat ? 'border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/40' : ''}
      />
    </div>
  );
};

export default MonitoringStats;
