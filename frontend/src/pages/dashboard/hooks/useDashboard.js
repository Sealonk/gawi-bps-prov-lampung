import { useState, useEffect, useCallback } from 'react';
import {
  getDashboardStats,
  getDashboardChart,
  getRapatToday,
  getTravelToday,
} from '../../../services/dashboardService';
import {
  downloadSuratTugasPdf,
  getSuratTugasDetail,
} from '../../../services/perjalananDinasService';
import { showAlert } from '../../../lib/sweetalert';
import useFilterTahunOptions from '../../../hooks/useFilterTahunOptions';

/**
 * Custom Hook: useDashboard
 * 
 * Mengisolasi state data statistik, grafik tren, rapat hari ini,
 * petugas dinas hari ini, serta penanganan unduh berkas dan modal rincian pelaksana.
 */
export const useDashboard = () => {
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
      chart: { type: 'area', height: 350, toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2 },
      xAxis: {
        categories: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Oct', 'Nov', 'Des'],
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: { show: true },
      grid: { strokeDashArray: 4, yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
      colors: ['#3b82f6', '#10b981'],
      fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 100] } },
      tooltip: { theme: 'light', y: { formatter: (val) => val } },
    },
  });

  const [rapatToday, setRapatToday] = useState([]);
  const [perjadinToday, setPerjadinToday] = useState([]);
  const [penugasanToday, setPenugasanToday] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const { yearOptions } = useFilterTahunOptions();

  const [perjadinPagination, setPerjadinPagination] = useState({ page: 1, limit: 5 });
  const [penugasanPagination, setPenugasanPagination] = useState({ page: 1, limit: 5 });
  const [loading, setLoading] = useState(true);

  // Modal Pelaksana State
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [selectedSuratTugas, setSelectedSuratTugas] = useState(null);
  const [modalPelaksanaList, setModalPelaksanaList] = useState([]);
  const [loadingPelaksana, setLoadingPelaksana] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, chartRes, zoomRes, travelRes] = await Promise.all([
        getDashboardStats(),
        getDashboardChart(year),
        getRapatToday(),
        getTravelToday(),
      ]);

      const statsPayload = statsRes?.data || statsRes || {};
      setStats({
        jumlah_pegawai: statsPayload.jumlah_pegawai || 0,
        jumlah_surat_tugas_terbit: statsPayload.jumlah_surat_tugas_terbit || 0,
        jumlah_permohonan_menunggu: statsPayload.jumlah_permohonan_menunggu || 0,
        jumlah_surat_tugas_belum_ttd: statsPayload.jumlah_surat_tugas_belum_ttd || 0,
        jumlah_laporan_submit: statsPayload.jumlah_laporan_submit || 0,
        jumlah_laporan_approve: statsPayload.jumlah_laporan_approve || 0,
        jumlah_laporan_reject: statsPayload.jumlah_laporan_reject || 0,
        jumlah_laporan_finish: statsPayload.jumlah_laporan_finish || 0,
        rapat_today: statsPayload.rapat_today || statsPayload.jumlah_booking_rapat_sampai_hari_ini || 0,
      });
      setAsOf(statsRes?.meta?.as_of || '');

      setChartData((prev) => {
        const payload = chartRes?.data || chartRes || {};
        const categories = Array.isArray(payload.categories) ? payload.categories : prev.options.xAxis.categories;
        const series = Array.isArray(payload.series) && payload.series.length > 0 ? payload.series : [
          { name: 'Surat Tugas', data: payload.surat_tugas || [] },
          { name: 'Laporan', data: payload.laporan || [] },
        ];
        return {
          ...prev,
          series,
          options: { ...prev.options, xaxis: { ...prev.options.xaxis, categories } },
        };
      });

      const rapatItems = Array.isArray(zoomRes?.data) ? zoomRes.data : (Array.isArray(zoomRes) ? zoomRes : []);
      const formatWaktuRangeWIB = (mulai, selesai) => {
        const m = mulai ? `${String(mulai).slice(0, 5).replace(':', '.')} WIB` : '';
        const s = selesai ? `${String(selesai).slice(0, 5).replace(':', '.')} WIB` : '';
        return m && s ? `${m} - ${s}` : (m || s || '');
      };

      setRapatToday(
        rapatItems.map((item) => ({
          id: item.id,
          slug: item.slug || item.id,
          topic: item.nama_kegiatan || item.topik || item.topic || '',
          time: item.waktu_mulai && item.waktu_selesai ? formatWaktuRangeWIB(item.waktu_mulai, item.waktu_selesai) : (item.time || ''),
          room: item.rapat_room?.nama_room || item.ruangan || item.room || item.nama_room || '-',
          host: item.penanggung_jawab && item.penanggung_jawab !== '-' ? item.penanggung_jawab : (item.penanggungJawab?.nama_gelar || item.penanggungJawab?.nama || '-'),
          jenis: item.jenis_rapat || item.jenis || '',
          status: item.status || '',
        }))
      );

      const travelPayload = travelRes?.data || travelRes || {};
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
        pelaksanaList: Array.isArray(item.pelaksana) ? item.pelaksana : [],
        pelaksanaDetails: Array.isArray(item.pelaksana_details) ? item.pelaksana_details : [],
        countPegawai: Number(item.count_pegawai || 0),
        countMitra: Number(item.count_mitra || 0),
        satuanKerjaNama: item.satuan_kerja_nama || null,
        sumberAnggaran: item.sumber_anggaran || '-',
        kodeAnggaran: item.kode_anggaran || '',
        hasFile: !!(item.file_path || item.file_surat_tugas),
      });

      setPerjadinToday((travelPayload.perjadin || []).map(transformItem));
      setPenugasanToday((travelPayload.penugasan || []).map(transformItem));
    } catch (err) {
      console.error('API fetch failed in Dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [year]);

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
      link.setAttribute('download', safeNoSurat ? `Surat Tugas_${safeNoSurat}.pdf` : `Surat Tugas_${id}.pdf`);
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

  return {
    stats,
    asOf,
    chartData,
    rapatToday,
    perjadinToday,
    penugasanToday,
    year,
    setYear,
    yearOptions,
    perjadinPagination,
    setPerjadinPagination,
    penugasanPagination,
    setPenugasanPagination,
    loading,
    isPelaksanaModalOpen,
    setIsPelaksanaModalOpen,
    selectedSuratTugas,
    modalPelaksanaList,
    loadingPelaksana,
    handlePreviewPdf,
    handleOpenPelaksana,
  };
};
