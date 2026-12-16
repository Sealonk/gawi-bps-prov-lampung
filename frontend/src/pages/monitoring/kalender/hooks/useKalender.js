import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMonitoringKalender, getSuratTugasDetail } from '../../../../services/perjalananDinasService';
import { getSatuanKerja } from '../../../../services/satuanKerjaService';
import { getTimKerja } from '../../../../services/timKerjaService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';
import { parseLocalDate } from '../../../../lib/dateUtils';

/**
 * Custom hook untuk mengelola state dan data kalender monitoring perjadin.
 */
export const useKalender = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [asOf, setAsOf] = useState('');
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filters, setFilters] = useState({
    satuan_kerja_kode: '',
    tim_kerja_id: ''
  });
  const [satkerOptions, setSatkerOptions] = useState([]);
  const [timKerjaOptions, setTimKerjaOptions] = useState([]);

  // Fetch initial Satker options & apply initial Global Satker Filter
  useEffect(() => {
    const fetchSatkerOptions = async () => {
      try {
        const satkerRes = await getSatuanKerja({ limit: 1000 });
        const satkerPayload = satkerRes.data || satkerRes;
        const satkerList = Array.isArray(satkerPayload) ? satkerPayload : (satkerPayload.data || []);
        setSatkerOptions(satkerList);

        if (user && !checkRole(user, ANY_ADMIN_ROLES)) {
          const userSatkerId = user.satuan_kerja_kode || user.pegawai?.satuan_kerja_kode;
          if (userSatkerId) {
            setFilters((prev) => ({ ...prev, satuan_kerja_kode: userSatkerId }));
          }
        }
      } catch (error) {
        console.error('Failed to fetch options', error);
      }
    };

    if (user) {
      fetchSatkerOptions();
    }
  }, [user]);

  // Fetch Tim Kerja options based on selected / user Satker
  useEffect(() => {
    const fetchTimKerjaOptions = async () => {
      try {
        const resolvedSatkerId = filters.satuan_kerja_kode || user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
        const params = { limit: 1000 };
        if (resolvedSatkerId) {
          params.satuan_kerja_kode = resolvedSatkerId;
        }

        const timRes = await getTimKerja(params);
        const timPayload = timRes.data || timRes;
        let timList = Array.isArray(timPayload) ? timPayload : (timPayload.data || []);
        timList = [...timList].sort((a, b) =>
          String(a.kode || '').localeCompare(String(b.kode || ''), 'id', { numeric: true })
        );
        setTimKerjaOptions(timList);
      } catch (error) {
        console.error('Failed to fetch tim kerja options', error);
        setTimKerjaOptions([]);
      }
    };

    if (user) {
      fetchTimKerjaOptions();
    }
  }, [user, filters.satuan_kerja_kode]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
        satuan_kerja_kode: filters.satuan_kerja_kode,
        tim_kerja_id: filters.tim_kerja_id
      };

      const response = await getMonitoringKalender(params);
      setAsOf(response?.meta?.as_of || '');
      const rawData = response?.data;
      const calendarEvents = Array.isArray(rawData) ? rawData : (rawData?.data || []);

      const uniqueEvents = calendarEvents.map((evt) => {
        const startStr = evt.start.split('T')[0];
        const endStr = evt.end.split('T')[0];
        const start = parseLocalDate(startStr);
        const end = parseLocalDate(endStr);

        return {
          ...evt,
          startDateStr: startStr,
          endDateStr: endStr,
          duration: (end - start) / (1000 * 60 * 60 * 24) + 1
        };
      });

      uniqueEvents.sort((a, b) => {
        if (a.startDateStr !== b.startDateStr) {
          return a.startDateStr.localeCompare(b.startDateStr);
        }
        return b.duration - a.duration;
      });

      const assignedLanes = [];
      uniqueEvents.forEach((evt) => {
        let laneIndex = -1;
        for (let i = 0; i < assignedLanes.length; i++) {
          if (assignedLanes[i] < evt.startDateStr) {
            laneIndex = i;
            break;
          }
        }

        if (laneIndex === -1) {
          laneIndex = assignedLanes.length;
          assignedLanes.push(evt.endDateStr);
        } else {
          assignedLanes[laneIndex] = evt.endDateStr;
        }
        evt.lane = laneIndex;
      });

      const mappedEvents = [];
      uniqueEvents.forEach((evt) => {
        const startDate = parseLocalDate(evt.startDateStr);
        const endDate = parseLocalDate(evt.endDateStr);

        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
          if (d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear()) {
            const dateStr = d.toISOString().split('T')[0];
            let pegawaiName = evt.title;
            let activityTitle = evt.extendedProps?.tujuan || evt.title;

            if (evt.title.includes(' - ')) {
              const parts = evt.title.split(' - ');
              pegawaiName = parts[0];
            }

            mappedEvents.push({
              id: evt.id,
              date: dateStr,
              title: activityTitle,
              pegawai: pegawaiName,
              satker: evt.extendedProps?.satker || '-',
              status: evt.extendedProps?.status ? 'approved' : 'pending',
              lane: evt.lane,
              isStart: d.toISOString().split('T')[0] === evt.startDateStr,
              isEnd: d.toISOString().split('T')[0] === evt.endDateStr,
              detail: {
                ...evt,
                no_surat: evt.extendedProps?.no_surat || evt.no_surat,
                tujuan: evt.extendedProps?.tujuan || evt.tujuan_kegiatan || evt.judul,
                tanggal_surat: evt.extendedProps?.tanggal_surat || evt.extendedProps?.tgl_surat || evt.tgl_surat,
                lokasi: evt.extendedProps?.lokasi || evt.extendedProps?.lokasi_tujuan || evt.lokasi_tujuan || evt.extendedProps?.tujuan_lokasi,
                pelaksanas: evt.extendedProps?.pelaksanas || evt.pelaksanas || evt.pelaksana
              }
            });
          }
        }
      });

      setEvents(mappedEvents);
    } catch (error) {
      console.error('Failed to fetch calendar events:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [currentDate, filters]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleEventClick = async (event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);

    if (event.id) {
      setLoadingDetail(true);
      try {
        const res = await getSuratTugasDetail(event.id);
        const detailedData = res.data || res;
        setSelectedEvent((prev) => ({
          ...prev,
          detail: {
            ...prev.detail,
            ...detailedData
          }
        }));
      } catch (error) {
        console.error('Failed to fetch full surat tugas detail:', error);
      } finally {
        setLoadingDetail(false);
      }
    }
  };

  return {
    navigate,
    currentDate,
    events,
    loading,
    asOf,
    loadingDetail,
    selectedEvent,
    isModalOpen,
    setIsModalOpen,
    filters,
    setFilters,
    satkerOptions,
    timKerjaOptions,
    fetchEvents,
    handlePrevMonth,
    handleNextMonth,
    handleToday,
    handleEventClick
  };
};
