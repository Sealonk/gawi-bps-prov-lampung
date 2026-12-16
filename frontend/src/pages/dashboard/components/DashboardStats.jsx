import React from 'react';
import StatCard from '../../../components/ui/StatCard';
import {
  Users,
  Plane,
  FileText,
  Clock,
  Calendar,
  CheckCircle2,
  FileCheck,
  ShieldAlert,
} from 'lucide-react';

/**
 * DashboardStats Component
 * 
 * Menampilkan grid kartu metrik utama di halaman Dashboard.
 */
const DashboardStats = ({ stats = {} }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Jumlah Pegawai"
        value={stats.jumlah_pegawai || 0}
        icon={<Users size={24} />}
        to="/master/pegawai"
        color="primary"
      />
      <StatCard
        title="Surat Tugas Terbit"
        value={stats.jumlah_surat_tugas_terbit || 0}
        icon={<Plane size={24} />}
        to="/penugasan/surat-tugas"
        color="secondary"
      />
      <StatCard
        title="Permohonan Menunggu"
        value={stats.jumlah_permohonan_menunggu || 0}
        icon={<Clock size={24} />}
        to="/penugasan/permohonan?tab=submit"
        color="warning"
      />
      <StatCard
        title="Belum E-TTD"
        value={stats.jumlah_surat_tugas_belum_ttd || 0}
        icon={<FileText size={24} />}
        to="/penugasan/surat-tugas?tab=belum_file"
        color="danger"
      />
      <StatCard
        title="Laporan Disubmit"
        value={stats.jumlah_laporan_submit || 0}
        icon={<FileCheck size={24} />}
        to="/perjalanan-dinas/laporan?tab=submit"
        color="primary"
      />
      <StatCard
        title="Laporan Disetujui"
        value={stats.jumlah_laporan_approve || 0}
        icon={<CheckCircle2 size={24} />}
        to="/perjalanan-dinas/laporan?tab=approve"
        color="secondary"
      />
      <StatCard
        title="Laporan Revisi"
        value={stats.jumlah_laporan_reject || 0}
        icon={<ShieldAlert size={24} />}
        to="/perjalanan-dinas/laporan?tab=reject"
        color="danger"
      />
      <StatCard
        title="Rapat Hari Ini"
        value={stats.rapat_today || 0}
        icon={<Calendar size={24} />}
        to="/rapat/booking"
        color="warning"
      />
    </div>
  );
};

export default DashboardStats;
