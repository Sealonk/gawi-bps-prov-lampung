import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toIsoDate, addDaysIso, isValidIsoDate, formatTanggalIndo } from '../../../lib/dateUtils';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const apiPublicAktivitas = axios.create({
    baseURL: API_BASE.endsWith('/') ? API_BASE.slice(0, -1) : API_BASE,
    headers: { Accept: 'application/json' },
});

export const buildFotoSrc = (token, punyaFoto) =>
    punyaFoto ? `${apiPublicAktivitas.defaults.baseURL}/aktivitas/publik/${token}/foto` : null;

export const formatDayHeader = (isoDate, referenceTanggal) => {
    const label = formatTanggalIndo(isoDate, { weekday: 'long', day: 'numeric', month: 'long' });
    return isoDate === addDaysIso(referenceTanggal, 1) ? `Besok · ${label}` : label;
};

/**
 * Menghapus frasa unit BPS (mis. "BPS Provinsi", "BPS Kabupaten/Kota") dari teks jabatan
 * agar tampilan profil lebih ringkas karena satuan kerja sudah ditampilkan terpisah.
 */
export const formatJabatanRingkas = (jabatan) => {
    const raw = String(jabatan || '').trim();
    if (!raw) return '';
    const cleaned = raw
        .replace(/\s*\bBPS\s+(?:Provinsi|Kabupaten\/Kota|Kabupaten|Kota|Kab\.\/Kota|Kab\.|RI)\b.*$/i, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    return cleaned || raw;
};

/**
 * Custom hook pengelola data publik aktivitas pegawai (TanStack Query),
 * direktori pegawai, navigasi tanggal via URL & keyboard, serta drawer mobile.
 */
export const useAktivitasPublic = () => {
    const { token } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const today = toIsoDate();
    const qTanggal = searchParams.get('tanggal');
    const tanggal = isValidIsoDate(qTanggal) ? qTanggal : today;
    const isToday = tanggal === today;

    const [tab, setTab] = useState('pada');
    const [drawer, setDrawer] = useState(false);
    const dateInputRef = useRef(null);
    const pendingTabRef = useRef(null);

    // Simpan token pertama untuk memuat direktori sekali dan di-cache 5 menit
    const dirTokenRef = useRef(token);
    if (!dirTokenRef.current && token) {
        dirTokenRef.current = token;
    }

    const {
        data: dirList = [],
        isLoading: dirLoading,
        isError: dirError,
    } = useQuery({
        queryKey: ['aktivitas-public', 'direktori', dirTokenRef.current],
        queryFn: async () => {
            const res = await apiPublicAktivitas.get(`/aktivitas/publik/${dirTokenRef.current}/direktori`);
            return res.data?.data || [];
        },
        enabled: !!dirTokenRef.current,
        staleTime: 5 * 60 * 1000,
    });

    const {
        data,
        isLoading: firstLoad,
        isFetching: fetching,
        error: queryError,
        refetch,
    } = useQuery({
        queryKey: ['aktivitas-public', 'detail', token, tanggal],
        queryFn: async () => {
            const res = await apiPublicAktivitas.get(`/aktivitas/publik/${token}`, { params: { tanggal } });
            return res.data?.data || null;
        },
        enabled: !!token,
        placeholderData: keepPreviousData,
        staleTime: 60 * 1000,
        retry: 1,
    });

    const error = queryError
        ? queryError?.response?.data?.message || 'Gagal memuat data. Periksa koneksi internet Anda.'
        : '';

    useEffect(() => {
        if (pendingTabRef.current) {
            setTab(pendingTabRef.current);
            pendingTabRef.current = null;
        } else {
            setTab('pada');
        }
    }, [token, tanggal]);

    const setTanggal = useCallback(
        (next) => {
            const params = new URLSearchParams(searchParams);
            if (next === today) params.delete('tanggal');
            else params.set('tanggal', next);
            setSearchParams(params, { replace: true });
        },
        [searchParams, setSearchParams, today]
    );

    const selectMonth = useCallback(
        (year, month) => {
            const paddedMonth = String(month).padStart(2, '0');
            const selectedPrefix = `${year}-${paddedMonth}`;
            const nextTanggal = selectedPrefix === today.slice(0, 7) ? today : `${selectedPrefix}-01`;

            if (nextTanggal === tanggal) {
                setTab('bulan_ini');
                return;
            }
            pendingTabRef.current = 'bulan_ini';
            setTanggal(nextTanggal);
        },
        [tanggal, today, setTanggal]
    );

    // Navigasi hari menggunakan panah kiri/kanan keyboard
    useEffect(() => {
        const onKey = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
            if (e.key === 'ArrowLeft') setTanggal(addDaysIso(tanggal, -1));
            if (e.key === 'ArrowRight') setTanggal(addDaysIso(tanggal, 1));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [tanggal, setTanggal]);

    useEffect(() => {
        document.body.style.overflow = drawer ? 'hidden' : '';
        return () => {
            document.body.style.overflow = '';
        };
    }, [drawer]);

    const dateLabel = formatTanggalIndo(tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const dateShort = formatTanggalIndo(tanggal, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

    const pada = data?.pada_tanggal || [];
    const setelahnya = data?.setelahnya || [];
    const bulanIni = data?.bulan_ini || [];
    const bulanLabel = data?.bulan_label || formatTanggalIndo(tanggal, { month: 'long', year: 'numeric' });

    const grouped = useMemo(() => {
        const map = {};
        setelahnya.forEach((item) => {
            (map[item.tanggal_mulai] = map[item.tanggal_mulai] || []).push(item);
        });
        return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
    }, [setelahnya]);

    const groupedBulanIni = useMemo(() => {
        const map = {};
        bulanIni.forEach((item) => {
            (map[item.tanggal_mulai] = map[item.tanggal_mulai] || []).push(item);
        });
        return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
    }, [bulanIni]);

    return {
        token,
        today,
        tanggal,
        isToday,
        setTanggal,
        selectMonth,
        dateLabel,
        dateShort,
        dateInputRef,
        data,
        firstLoad,
        fetching,
        error,
        refetch,
        pada,
        setelahnya,
        bulanIni,
        bulanLabel,
        grouped,
        groupedBulanIni,
        tab,
        setTab,
        drawer,
        setDrawer,
        dir: {
            list: dirList,
            loading: dirLoading,
            error: dirError ? 'Daftar pegawai tidak dapat dimuat.' : '',
        },
    };
};
