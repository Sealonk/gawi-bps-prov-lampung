import React, { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import Chart from 'react-apexcharts';
import {
  FileText,
  Clock,
  DollarSign,
  Plane,
  TrendingUp,
  Calendar,
  Users,
  UserCheck,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  LayoutDashboard,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  Star,
  CheckCircle2,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import PdfIcon from '../../components/ui/PdfIcon';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../../components/ui/Table';
import {
  getDashboardStats,
  getDashboardChart,
  getRapatToday,
  getTravelToday,
} from '../../services/dashboardService';
import {
  downloadSuratTugasPdf,
  getSuratTugasDetail,
} from '../../services/perjalananDinasService';
import { showAlert } from '../../lib/sweetalert';
import InformasiPopup from '../../components/ui/InformasiPopup';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';
import { formatDateRange } from '../../lib/dateUtils';

const Dashboard = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    jumlah_pegawai: 0,
    jumlah_surat_tugas_terbit: 0,
    jumlah_permohonan_menunggu: 0,
    jumlah_surat_tugas_belum_ttd: 0,
    jumlah_laporan_submit: 0,
    jumlah_laporan_approve: 0,
    jumlah_laporan_reject: 0,
    jumlah_laporan_finish: 0,
    rapat_today: 0,
  });
  const [asOf, setAsOf] = useState('');

  const [chartData, setChartData] = useState({
    series: [
      { name: 'Surat Tugas', data: [] },
      { name: 'Laporan', data: [] },
    ],
    options: {
      chart: {
        type: 'area',
        height: 350,
        toolbar: { show: false },
        fontFamily: 'Inter, sans-serif',
      },
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2 },
      xAxis: {
        categories: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Oct', 'Nov', 'Des'],
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: { show: true },
      grid: {
        strokeDashArray: 4,
        yaxis: { lines: { show: true } },
        xaxis: { lines: { show: false } },
        padding: { top: 0, right: 0, bottom: 0, left: 10 },
      },
      colors: ['#3b82f6', '#10b981'],
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.4,
          opacityTo: 0.05,
          stops: [0, 100],
        },
      },
      tooltip: {
        theme: 'light',
        y: { formatter: (val) => Number(val || 0).toLocaleString('id-ID') },
      },
    },
  });

  const [rapatToday, setRapatToday] = useState([]);
  const [perjadinToday, setPerjadinToday] = useState([]);
  const [penugasanToday, setPenugasanToday] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const { yearOptions } = useFilterTahunOptions();

  const [perjadinPagination, setPerjadinPagination] = useState({
    page: 1,
    limit: 5,
  });
  const [penugasanPagination, setPenugasanPagination] = useState({
    page: 1,
    limit: 5,
  });
  const [loading, setLoading] = useState(true);

  // Pelaksana Modal State
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedSuratTugas, setSelectedSuratTugas] = useState(null);
  const [modalPelaksanaList, setModalPelaksanaList] = useState([]);
  const [loadingPelaksana, setLoadingPelaksana] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      try {
        const [statsRes, chartRes, zoomRes, travelRes] = await Promise.all([
          queryClient.fetchQuery({ queryKey: ['dashboard', 'stats'], queryFn: getDashboardStats, staleTime: 120_000 }),
          queryClient.fetchQuery({ queryKey: ['dashboard', 'chart', year], queryFn: () => getDashboardChart(year), staleTime: 120_000 }),
          queryClient.fetchQuery({ queryKey: ['dashboard', 'rapat-today'], queryFn: getRapatToday, staleTime: 120_000 }),
          queryClient.fetchQuery({ queryKey: ['dashboard', 'travel-today'], queryFn: getTravelToday, staleTime: 120_000 }),
        ]);

        const statsPayload = statsRes?.data || statsRes || {};
        const statsMeta = statsRes?.meta || {};
        setStats({
          jumlah_pegawai: statsPayload.jumlah_pegawai || 0,
          jumlah_surat_tugas_terbit: statsPayload.jumlah_surat_tugas_terbit || 0,
          jumlah_permohonan_menunggu: statsPayload.jumlah_permohonan_menunggu || 0,
          jumlah_surat_tugas_belum_ttd: statsPayload.jumlah_surat_tugas_belum_ttd || 0,
          jumlah_laporan_submit: statsPayload.jumlah_laporan_submit || 0,
          jumlah_laporan_approve: statsPayload.jumlah_laporan_approve || 0,
          jumlah_laporan_reject: statsPayload.jumlah_laporan_reject || 0,
          jumlah_laporan_finish: statsPayload.jumlah_laporan_finish || 0,
          rapat_today:
            statsPayload.rapat_today ||
            statsPayload.jumlah_booking_rapat_sampai_hari_ini ||
            statsPayload.jumlah_booking_rapat ||
            0,
        });
        setAsOf(statsMeta.as_of || '');

        setChartData((prev) => {
          const payload = chartRes?.data || chartRes || {};
          const categories = Array.isArray(payload.categories) ? payload.categories : prev.options.xAxis.categories;
          const series =
            Array.isArray(payload.series) && payload.series.length > 0
              ? payload.series
              : [
                  { name: 'Surat Tugas', data: payload.surat_tugas || [] },
                  { name: 'Laporan', data: payload.laporan || [] },
                ];

          return {
            ...prev,
            series,
            options: {
              ...prev.options,
              xaxis: {
                ...prev.options.xaxis,
                categories,
              },
            },
          };
        });

        const rapatPayload = zoomRes?.data || zoomRes || [];
        const rapatItems = Array.isArray(rapatPayload) ? rapatPayload : (rapatPayload.data || []);

        const formatWaktuWIB = (raw) => {
          if (!raw) return '';
          const hm = String(raw).slice(0, 5).replace(':', '.');
          return hm ? `${hm} WIB` : '';
        };

        const formatWaktuRangeWIB = (mulai, selesai) => {
          const m = formatWaktuWIB(mulai);
          const s = formatWaktuWIB(selesai);
          if (m && s) return `${m} - ${s}`;
          if (m) return m;
          if (s) return s;
          return '';
        };

        setRapatToday(
          rapatItems.map((item) => ({
            id: item.id,
            slug: item.slug || item.id,
            topic: item.nama_kegiatan || item.topik || item.topic || '',
            time:
              item.waktu_mulai && item.waktu_selesai
                ? formatWaktuRangeWIB(item.waktu_mulai, item.waktu_selesai)
                : (item.time || ''),
            room:
              item.rapat_room?.nama_room ||
              item.ruangan ||
              item.room ||
              item.nama_room ||
              '-',
            host:
              item.penanggung_jawab && item.penanggung_jawab !== '-'
                ? item.penanggung_jawab
                : (item.penanggungJawab?.nama_gelar ||
                    item.penanggungJawab?.nama ||
                    item.peminjam ||
                    item.host ||
                    '-'),
            jenis: item.jenis_rapat || item.jenis || '',
            status: item.status || '',
          }))
        );

        const travelPayload = travelRes?.data || travelRes || {};
        const perjadinItems = Array.isArray(travelPayload.perjadin) ? travelPayload.perjadin : (travelPayload.data?.perjadin || []);
        const penugasanItems = Array.isArray(travelPayload.penugasan) ? travelPayload.penugasan : (travelPayload.data?.penugasan || []);

        const transformItem = (item) => ({
          id: item.slug || item.surat_tugas_id || item.id,
          suratTugasId: item.surat_tugas_id || item.id,
          slug: item.slug || '',
          nomorSurat: item.nomor_surat || '',
          tanggalSurat: item.tanggal_surat || '',
          tujuanKegiatan: item.tujuan_kegiatan || '',
          lokasiTujuan: item.lokasi_tujuan || '',
          tanggalBerangkat: item.tanggal_berangkat || '',
          tanggalPulang: item.tanggal_pulang || '',
          tglBerangkatRaw: item.tgl_berangkat_raw || '',
          tglPulangRaw: item.tgl_pulang_raw || '',
          pelaksanaList: Array.isArray(item.pelaksana) ? item.pelaksana : [],
          pelaksanaDetails: Array.isArray(item.pelaksana_details) ? item.pelaksana_details : [],
          countPegawai: Number(item.count_pegawai || 0),
          countMitra: Number(item.count_mitra || 0),
          satuanKerjaNama: item.satuan_kerja_nama || null,
          sumberAnggaran: item.sumber_anggaran || '-',
          kodeAnggaran: item.kode_anggaran || '',
          hasFile: !!(item.file_path || item.file_surat_tugas),
        });

        setPerjadinToday(perjadinItems.map(transformItem));
        setPenugasanToday(penugasanItems.map(transformItem));
      } catch (err) {
        console.error('API fetch failed:', err);
        setStats({
          jumlah_pegawai: 0,
          jumlah_surat_tugas_terbit: 0,
          jumlah_permohonan_menunggu: 0,
          jumlah_surat_tugas_belum_ttd: 0,
          jumlah_laporan_submit: 0,
          jumlah_laporan_approve: 0,
          jumlah_laporan_reject: 0,
          jumlah_laporan_finish: 0,
          rapat_today: 0,
        });
        setChartData((prev) => ({
          ...prev,
          series: [
            { name: 'Surat Tugas', data: [] },
            { name: 'Laporan', data: [] },
          ],
        }));
        setRapatToday([]);
        setPerjadinToday([]);
        setPenugasanToday([]);
      }
    } catch (error) {
      console.error('Error in dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, [queryClient, year]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePreviewPdf = async (id, noSurat) => {
    try {
      showAlert.loading('Sedang mengunduh PDF...');
      const response = await downloadSuratTugasPdf(id);
      showAlert.close();

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeNoSurat = (noSurat || '').toString().replace(/[/\\:]/g, '-');
      const fileName = safeNoSurat
        ? `Surat Tugas_${safeNoSurat}.pdf`
        : `Surat Tugas_${id}.pdf`;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Download PDF failed:', error);
      showAlert.error('Gagal mengunduh file surat tugas');
    }
  };

  const handleOpenPelaksana = async (item) => {
    setSelectedSuratTugas(item);
    setIsPelaksanaModalOpen(true);
    if (item.pelaksanaDetails && item.pelaksanaDetails.length > 0) {
      setModalPelaksanaList(item.pelaksanaDetails);
      setLoadingPelaksana(false);
      return;
    }
    setLoadingPelaksana(true);
    try {
      const res = await getSuratTugasDetail(item.slug || item.suratTugasId);
      const detail = res?.data || res;
      setModalPelaksanaList(detail?.pelaksanas || detail?.pelaksana || []);
    } catch (err) {
      console.error('Gagal memuat pelaksana:', err);
      setModalPelaksanaList([]);
    } finally {
      setLoadingPelaksana(false);
    }
  };

  // Action Center Items
  const totalPendingAction =
    (stats.jumlah_permohonan_menunggu || 0) +
    (stats.jumlah_surat_tugas_belum_ttd || 0) +
    (stats.jumlah_laporan_submit || 0) +
    (stats.jumlah_laporan_reject || 0);

  const actionItems = [
    {
      key: 'permohonan_menunggu',
      title: 'Permohonan Menunggu Verifikasi',
      count: stats.jumlah_permohonan_menunggu || 0,
      desc: 'Permohonan penugasan diajukan yang belum diverifikasi',
      link: '/penugasan/permohonan?tab=submit',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
      borderClass: 'border-amber-200 dark:border-amber-800/60',
      icon: <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
    },
    {
      key: 'surat_tugas_belum_ttd',
      title: 'Surat Tugas Belum E-TTD',
      count: stats.jumlah_surat_tugas_belum_ttd || 0,
      desc: 'Surat tugas diterbitkan yang belum diunggah berkas E-TTD',
      link: '/penugasan/surat-tugas?tab=belum_file',
      badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
      borderClass: 'border-rose-200 dark:border-rose-800/60',
      icon: <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
    },
    {
      key: 'laporan_submit',
      title: 'Laporan Menunggu Persetujuan',
      count: stats.jumlah_laporan_submit || 0,
      desc: 'Laporan perjadin diajukan dan menunggu verifikasi',
      link: '/perjalanan-dinas/laporan?tab=submit',
      badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
      borderClass: 'border-blue-200 dark:border-blue-800/60',
      icon: <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
    },
    {
      key: 'laporan_reject',
      title: 'Laporan Perlu Revisi',
      count: stats.jumlah_laporan_reject || 0,
      desc: 'Laporan perjadin yang dikembalikan/ditolak untuk diperbaiki',
      link: '/perjalanan-dinas/laporan?tab=reject',
      badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
      borderClass: 'border-orange-200 dark:border-orange-800/60',
      icon: <ShieldAlert className="w-5 h-5 text-orange-600 dark:text-orange-400" />,
    },
  ];

  // Helper for rendering table
  const RenderTable = ({
    items,
    pagination,
    setPagination,
    title,
    badgeText,
    badgeClass,
    seeAllLink,
  }) => {
    const total = items.length;
    const startIndex = (pagination.page - 1) * pagination.limit;
    const pageItems = items.slice(startIndex, startIndex + pagination.limit);

    return (
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </h3>
            {badgeText && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}
              >
                {badgeText}
              </span>
            )}
          </div>
          <Button
            variant="link"
            size="sm"
            leftIcon={null}
            className="text-primary hover:text-primary/80 font-semibold"
            onClick={() => navigate(seeAllLink || '/penugasan/surat-tugas')}
          >
            Lihat Semua
          </Button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700/60">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                <TableHeaderCell className="min-w-[220px]">Surat Tugas</TableHeaderCell>
                <TableHeaderCell>Tujuan, Lokasi & Waktu</TableHeaderCell>
                <TableHeaderCell className="text-center min-w-[140px]">Pelaksana</TableHeaderCell>
                <TableHeaderCell className="text-center w-28">Aksi</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageItems.length > 0 ? (
                pageItems.map((item, index) => {
                  const totalPelaksana =
                    (item.countPegawai || 0) + (item.countMitra || 0) ||
                    (item.pelaksanaList?.length || 0);
                  const countPegawai = item.countPegawai || 0;
                  const countMitra = item.countMitra || 0;

                  return (
                    <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <TableCell className="text-center text-xs text-gray-500 dark:text-gray-400">
                        {startIndex + index + 1}
                      </TableCell>
                      <TableCell className="min-w-[220px]">
                        <div className="font-semibold text-gray-900 dark:text-white text-sm">
                          {item.nomorSurat || '-'}
                        </div>
                        {item.tanggalSurat && (
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {item.tanggalSurat}
                          </div>
                        )}
                        {item.satuanKerjaNama && (
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {item.satuanKerjaNama}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.tujuanKegiatan || '-'}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          Lokasi: {Array.isArray(item.lokasiTujuan) ? item.lokasiTujuan.join(', ') : (item.lokasiTujuan || '-')}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          Waktu: {item.tanggalBerangkat && item.tanggalPulang
                            ? `${item.tanggalBerangkat} - ${item.tanggalPulang}`
                            : '-'}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {totalPelaksana === 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                            0 Pelaksana
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenPelaksana(item)}
                            className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer group"
                            title="Klik untuk melihat rincian pelaksana"
                          >
                            {countPegawai > 0 && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                                {countPegawai} Pegawai
                              </span>
                            )}
                            {countMitra > 0 && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 group-hover:bg-purple-200 dark:group-hover:bg-purple-800/60 transition-colors">
                                {countMitra} Mitra
                              </span>
                            )}
                            {countPegawai === 0 && countMitra === 0 && totalPelaksana > 0 && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                                {totalPelaksana} Pelaksana
                              </span>
                            )}
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            intent="view"
                            onClick={() => navigate(`/penugasan/surat-tugas/view/${item.slug || item.suratTugasId}`)}
                            title="Detail Surat Tugas"
                          >
                            <Info size={18} />
                          </Button>
                          {item.hasFile && (
                            <Button
                              intent="delete"
                              onClick={() => handlePreviewPdf(item.slug || item.suratTugasId, item.nomorSurat)}
                              title="Unduh E-TTD Surat Tugas"
                            >
                              <PdfIcon width={18} height={18} />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-gray-500 dark:text-gray-400">
                    Tidak ada kegiatan hari ini.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {total > 0 && (
          <div className="mt-4">
            <Pagination
              currentPage={pagination.page}
              totalItems={total}
              itemsPerPage={pagination.limit}
              onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
            />
          </div>
        )}
      </Card>
    );
  };

  return (
    <Layout>
      <PageLoading visible={loading} />
      {/* Informasi Popup */}
      <InformasiPopup />
      {/* Page Header */}
      <PageHeader
        icon={<LayoutDashboard size={22} />}
        title="Dashboard"
        subtitle="Ikhtisar aktivitas administrasi penugasan dan perjalanan dinas."
        extra={
          asOf && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Data kondisi {new Date(asOf).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} {new Date(asOf).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB
              </span>
            </div>
          )
        }
        breadcrumbItems={[
          { label: 'Home', to: '/', icon: 'home' },
          { label: 'Dashboard', to: '#' },
        ]}
      />

      {/* Stats Grid (KPI Utama — di atas Perlu Tindak Lanjut) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        <StatCard
          variant="blue"
          badge="Aktif"
          title="Pegawai Terdaftar"
          value={stats.jumlah_pegawai}
          footer={
            <span className="text-blue-50/90 text-xs font-medium flex items-center gap-1">
              Total pegawai terdaftar di sistem
            </span>
          }
          icon={<Users size={24} />}
        />
        <StatCard
          variant="orange"
          badge={String(year)}
          title="Surat Tugas Terbit"
          value={stats.jumlah_surat_tugas_terbit}
          footer={
            <span className="text-amber-50/90 text-xs font-medium flex items-center gap-1">
              Surat tugas diterbitkan tahun {year}
            </span>
          }
          icon={<FileText size={24} />}
        />
        <StatCard
          variant="emerald"
          badge="Realisasi"
          title="Laporan Perjadin"
          value={stats.jumlah_laporan_finish}
          subValue="Selesai"
          footer={
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/20 text-white">
                Submit: {Number(stats.jumlah_laporan_submit || 0).toLocaleString('id-ID')}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/20 text-white">
                Approve: {Number(stats.jumlah_laporan_approve || 0).toLocaleString('id-ID')}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/20 text-white">
                Finish: {Number(stats.jumlah_laporan_finish || 0).toLocaleString('id-ID')}
              </span>
            </div>
          }
          icon={<FileCheck size={24} />}
        />
        <StatCard
          variant="purple"
          badge="Akumulatif"
          title="Booking Rapat"
          value={stats.rapat_today}
          footer={
            <span className="text-purple-50/90 text-xs font-medium flex items-center gap-1">
              Total booking ruangan / zoom tahun {year}
            </span>
          }
          icon={<Calendar size={24} />}
        />
      </div>

      {/* Action Center / Perlu Tindak Lanjut (Tetap bergaya Outline) */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                {totalPendingAction > 0 && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${totalPendingAction > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              </span>
              Perlu Tindak Lanjut
            </h2>
            {totalPendingAction > 0 ? (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                {Number(totalPendingAction).toLocaleString('id-ID')} Menunggu
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 size={12} /> Up to Date
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {actionItems.map((item) => (
            <div
              key={item.key}
              onClick={() => navigate(item.link)}
              className={`p-4 rounded-xl border bg-white dark:bg-gray-800 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between ${
                item.count > 0 ? item.borderClass : 'border-gray-200 dark:border-gray-700/60 opacity-80 hover:opacity-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 group-hover:scale-105 transition-transform">
                    {item.icon}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      item.count > 0 ? item.badgeClass : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {Number(item.count || 0).toLocaleString('id-ID')}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-primary transition-colors line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                  {item.desc}
                </p>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between text-xs font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                <span>Tindak Lanjut</span>
                <ArrowRight size={14} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts & Rapat Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Chart Panel (2/3 width) */}
        <div className="lg:col-span-2">
          <Card className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-text-main">Statistik Perjalanan Dinas</h3>
              <Select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-28"
              >
                {yearOptions && yearOptions.length > 0 ? (
                  yearOptions.map((y) => (
                    <option key={y} value={Number(y)}>
                      {y}
                    </option>
                  ))
                ) : (
                  <option value={new Date().getFullYear()}>{new Date().getFullYear()}</option>
                )}
              </Select>
            </div>
            <div className="flex-1 w-full min-h-[300px]">
              <Chart
                options={chartData.options}
                series={chartData.series}
                type="area"
                height={320}
              />
            </div>
          </Card>
        </div>

        {/* Rapat Today (1/3 width) */}
        <div className="lg:col-span-1">
          <Card className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-text-main">Booking Rapat Hari Ini</h3>
              <Button
                variant="link"
                size="sm"
                leftIcon={null}
                className="text-primary hover:text-primary/80 font-semibold"
                onClick={() => navigate('/rapat/booking')}
              >
                Lihat Semua
              </Button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-2 max-h-[350px] custom-scrollbar">
              {rapatToday.length > 0 ? (
                rapatToday.map((rapat) => (
                  <div
                    key={rapat.id}
                    onClick={() => navigate(`/rapat/booking/view/${rapat.slug}`)}
                    className="p-3 border border-gray-100 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-primary" />
                        <span className="text-xs font-semibold text-primary px-2 py-0.5 bg-primary/10 rounded-full">
                          {rapat.room}
                        </span>
                      </div>
                      <span className="text-xs text-text-muted">{rapat.time}</span>
                    </div>
                    <h4 className="text-sm font-medium text-text-main mb-1 line-clamp-1">{rapat.topic}</h4>
                    <p className="text-xs text-text-muted flex items-center gap-1">
                      <Users size={12} /> {rapat.host}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-text-muted text-sm">
                  Tidak ada booking rapat hari ini.
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 gap-6">
        <RenderTable
          items={perjadinToday}
          pagination={perjadinPagination}
          setPagination={setPerjadinPagination}
          title="Perjalanan Dinas Hari Ini"
          badgeText="DIPA / Beranggaran"
          badgeClass="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
          seeAllLink="/penugasan/surat-tugas?tab=ada_anggaran"
        />
        <RenderTable
          items={penugasanToday}
          pagination={penugasanPagination}
          setPagination={setPenugasanPagination}
          title="Penugasan Hari Ini"
          badgeText="Tanpa Pembebanan"
          badgeClass="bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700"
          seeAllLink="/penugasan/surat-tugas?tab=tanpa_anggaran"
        />
      </div>

      {/* Modal Rincian Pelaksana Hari Ini */}
      <Modal
        isOpen={isPelaksanaModalOpen}
        onClose={() => {
          setIsPelaksanaModalOpen(false);
          setSelectedSuratTugas(null);
          setModalPelaksanaList([]);
        }}
        title="Daftar Pelaksana Surat Tugas"
        className="max-w-3xl"
      >
        {selectedSuratTugas && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800/70 rounded-xl p-3.5 text-sm space-y-1.5 border border-gray-100 dark:border-gray-700/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-gray-900 dark:text-white text-base">
                  {selectedSuratTugas.nomorSurat || '-'}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedSuratTugas.tanggalSurat || '-'}
                </div>
              </div>
              <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {selectedSuratTugas.tujuanKegiatan || '-'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-gray-200/60 dark:border-gray-700/60">
                {selectedSuratTugas.satuanKerjaNama && (
                  <span>
                    Satuan Kerja: <span className="font-medium text-gray-700 dark:text-gray-300">{selectedSuratTugas.satuanKerjaNama}</span>
                  </span>
                )}
                <span>
                  Lokasi: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {Array.isArray(selectedSuratTugas.lokasiTujuan)
                      ? selectedSuratTugas.lokasiTujuan.join(', ')
                      : (selectedSuratTugas.lokasiTujuan || '-')}
                  </span>
                </span>
                <span>
                  Waktu: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {selectedSuratTugas.tanggalBerangkat && selectedSuratTugas.tanggalPulang
                      ? `${selectedSuratTugas.tanggalBerangkat} - ${selectedSuratTugas.tanggalPulang}`
                      : '-'}
                  </span>
                </span>
                {selectedSuratTugas.sumberAnggaran && (
                  <span>
                    Pembebanan: <span className="font-medium text-gray-700 dark:text-gray-300">{selectedSuratTugas.sumberAnggaran}</span>
                  </span>
                )}
              </div>
            </div>

            {loadingPelaksana && modalPelaksanaList.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                <Clock size={16} className="animate-spin mr-2" />
                Memuat data pelaksana...
              </div>
            ) : modalPelaksanaList.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                Tidak ada data pelaksana
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 text-sm">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                      <TableHeaderCell>Nama</TableHeaderCell>
                      <TableHeaderCell>Lokasi / Tujuan</TableHeaderCell>
                      <TableHeaderCell>Waktu</TableHeaderCell>
                      <TableHeaderCell className="text-center">Kehadiran</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {modalPelaksanaList.map((p, idx) => {
                      const isMitra = (p.tipe_pelaksana || '').toLowerCase() === 'mitra';
                      const nama = p.pegawai?.nama_gelar || p.pegawai?.nama || p.mitra?.nama || p.nama || p.nip_nik || '-';
                      const nipNik = p.pegawai?.nip_baru || p.mitra?.nik_nip || p.nip_nik || '-';
                      const lokasiTujuan = p.lokasi_tujuan || selectedSuratTugas.lokasiTujuan || '-';
                      const waktuText = formatDateRange(
                        p.tgl_berangkat || selectedSuratTugas.tglBerangkatRaw || selectedSuratTugas.tanggalBerangkat,
                        p.tgl_pulang || selectedSuratTugas.tglPulangRaw || selectedSuratTugas.tanggalPulang
                      );
                      const isHadir = p.status_kehadiran === true || p.status_kehadiran === 1 || p.status_kehadiran === '1';

                      return (
                        <TableRow key={p.id || idx}>
                          <TableCell className="text-center text-gray-500 dark:text-gray-400 text-xs">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900 dark:text-white text-sm">
                                {nama}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                {nipNik}
                              </span>
                              <span
                                className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium ${
                                  isMitra
                                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                                }`}
                              >
                                {p.tipe_pelaksana || (isMitra ? 'Mitra' : 'Organik')}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-gray-700 dark:text-gray-300">
                              {Array.isArray(lokasiTujuan) ? lokasiTujuan.join(', ') : lokasiTujuan}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              {waktuText}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                isHadir
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                              }`}
                            >
                              {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPelaksanaModalOpen(false);
                  setSelectedSuratTugas(null);
                  setModalPelaksanaList([]);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default Dashboard;
