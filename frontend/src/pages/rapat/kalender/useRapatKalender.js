import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRapatKalender } from '../../../services/rapatService';
import { useSatkerLookup } from '../../../hooks/useMasterLookups';

export const jenisColors = {
  online: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-300',
  offline: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-300',
  hybrid: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 border-orange-300'
};

export const jenisLabels = {
  online: 'Online',
  offline: 'Offline',
  hybrid: 'Hybrid'
};

export const bulanNames = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Custom Hook useRapatKalender
 * Mengelola tanggal kalender aktif, fetch jadwal per bulan, dan filter satker / jenis
 */
export const useRapatKalender = () => {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [dayModalData, setDayModalData] = useState(null);
  const [filterJenis, setFilterJenis] = useState('');
  const { data: satuanKerjaList } = useSatkerLookup();
  const [filterSatker, setFilterSatker] = useState('');

  const bulan = currentDate.getMonth() + 1;
  const tahun = currentDate.getFullYear();

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = { bulan, tahun };
      if (filterJenis) params.jenis_rapat = filterJenis;
      if (filterSatker) params.satuan_kerja_kode = filterSatker;
      const res = await getRapatKalender(params);
      setBookings(res.data || []);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    } finally {
      setLoading(false);
    }
  }, [bulan, tahun, filterJenis, filterSatker]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(i);
    }
    return days;
  };

  const toLocalDateKey = (value) => {
    if (!value) return '';
    try {
      const d = value instanceof Date ? value : new Date(value);
      if (isNaN(d.getTime())) return '';
      const yy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    } catch {
      return '';
    }
  };

  const getBookingsForDay = (day) => {
    if (!day) return [];
    const dateStr = `${tahun}-${String(bulan).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return bookings.filter((b) => {
      const start = toLocalDateKey(b.tanggal);
      const end = toLocalDateKey(b.tanggal_selesai || b.tanggal);
      return dateStr >= start && dateStr <= end;
    });
  };

  const prevMonth = () => setCurrentDate(new Date(tahun, bulan - 2, 1));
  const nextMonth = () => setCurrentDate(new Date(tahun, bulan, 1));
  const today = () => setCurrentDate(new Date());

  const days = getDaysInMonth(currentDate);

  const isToday = (day) => {
    const now = new Date();
    return day === now.getDate() && bulan === now.getMonth() + 1 && tahun === now.getFullYear();
  };

  return {
    navigate,
    currentDate,
    bulan,
    tahun,
    days,
    bookings,
    loading,
    selectedBooking,
    setSelectedBooking,
    dayModalData,
    setDayModalData,
    filterJenis,
    setFilterJenis,
    filterSatker,
    setFilterSatker,
    satuanKerjaList,
    prevMonth,
    nextMonth,
    today,
    isToday,
    getBookingsForDay,
    fetchBookings
  };
};
