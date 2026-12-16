import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { checkRole } from '../../../utils/roleHelper';
import { AKTIVITAS_SUPERADMIN_ROLES, AKTIVITAS_ADMIN_ROLES } from '../../../constants/roles';
import { satkerLookupQuery } from '../../../services/satuanKerjaService';
import {
    getAktivitas,
    getAktivitasPegawai,
    regenerateAktivitasToken,
    createKegiatan,
    updateKegiatan,
    deleteKegiatan,
    buildAktivitasPublicUrl,
} from '../../../services/aktivitasService';
import { toIsoDate } from '../../../lib/dateUtils';
import { showAlert } from '../../../lib/sweetalert';
import { formatErrorMessage } from '../../../utils/errorHandler';
import { exportAktivitasToExcel } from '../utils/exportAktivitasExcel';

const EMPTY_FORM = {
    jenis: 'lainnya',
    judul: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    waktu_mulai: '',
    waktu_selesai: '',
    lokasi: '',
    keterangan: '',
};

const LIST_QUERY_KEY = ['aktivitas', 'list'];

/**
 * Custom hook pengelola state, caching TanStack Query, filter debounce,
 * cetak QR, dan operasi CRUD kegiatan pada halaman Aktivitas Pegawai.
 */
export const useAktivitas = () => {
    const today = toIsoDate();
    const firstOfMonth = `${today.slice(0, 8)}01`;
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useAuth();

    const canChooseSatker = checkRole(user, AKTIVITAS_SUPERADMIN_ROLES);
    const isAktivitasAdmin = checkRole(user, AKTIVITAS_ADMIN_ROLES);
    const userSatkerKode = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
    const userNipBaru = user?.nip_baru || user?.pegawai?.nip_baru || '';

    const canManagePegawai = useCallback(
        (nipBaru) => isAktivitasAdmin || (!!userNipBaru && String(nipBaru) === String(userNipBaru)),
        [isAktivitasAdmin, userNipBaru]
    );

    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState({
        from: firstOfMonth,
        to: today,
        search: '',
        satuan_kerja_kode: canChooseSatker ? '' : userSatkerKode,
        status_aktivitas: 'all',
    });
    const [searchInput, setSearchInput] = useState('');
    const [selected, setSelected] = useState([]);
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        if (!canChooseSatker && userSatkerKode && filters.satuan_kerja_kode !== userSatkerKode) {
            setFilters((prev) => ({ ...prev, satuan_kerja_kode: userSatkerKode }));
        }
    }, [canChooseSatker, userSatkerKode, filters.satuan_kerja_kode]);

    // State modal detail & QR Code
    const [detail, setDetail] = useState(null);
    const [detailRange, setDetailRange] = useState({ from: firstOfMonth, to: today });
    const [detailLoading, setDetailLoading] = useState(false);
    const qrWrapRef = useRef(null);

    // State modal form tambah/ubah kegiatan manual
    const [formOpen, setFormOpen] = useState(false);
    const [formNip, setFormNip] = useState('');
    const [formSlug, setFormSlug] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    // Debounce pencarian nama/NIP 400ms
    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters((prev) => {
                const nextSearch = searchInput.trim();
                if (prev.search === nextSearch) return prev;
                setPage(1);
                setSelected([]);
                return { ...prev, search: nextSearch };
            });
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const params = {
        ...filters,
        page,
        per_page: 10,
        search: filters.search || undefined,
        satuan_kerja_kode: filters.satuan_kerja_kode || undefined,
        status_aktivitas: filters.status_aktivitas && filters.status_aktivitas !== 'all' ? filters.status_aktivitas : undefined,
    };

    const { data, isFetching: loading, error, errorUpdatedAt, refetch } = useQuery({
        queryKey: [...LIST_QUERY_KEY, params],
        queryFn: ({ signal }) => getAktivitas(params, signal),
        placeholderData: keepPreviousData,
        staleTime: 60_000,
    });

    const paginator = data?.data;
    const summary = data?.summary || {};
    const rows = paginator?.data || [];
    const meta = {
        page: paginator?.current_page ?? page,
        perPage: paginator?.per_page ?? 10,
        total: paginator?.total ?? 0,
        lastPage: paginator?.last_page ?? 1,
    };

    const invalidateList = () => queryClient.invalidateQueries({ queryKey: LIST_QUERY_KEY });

    const { data: satkerRaw = [], isLoading: satkerLoading, isError: satkerError } = useQuery({
        ...satkerLookupQuery(),
        select: (res) => (Array.isArray(res.data) ? res.data : res.data?.data || []),
    });

    const satkerOptions = useMemo(
        () => [
            { value: '', label: satkerError ? 'Gagal memuat satuan kerja' : 'Semua satuan kerja' },
            ...satkerRaw.map((s) => ({ value: s.kode, label: `${s.kode} - ${s.nama}` })),
        ],
        [satkerRaw, satkerError]
    );

    useEffect(() => {
        if (error) showAlert.error(formatErrorMessage(error, 'Gagal memuat data aktivitas.'));
    }, [error, errorUpdatedAt]);

    const changeFilters = (updater) => {
        setFilters(updater);
        setPage(1);
        setSelected([]);
    };

    const allSelected = rows.length > 0 && rows.every((p) => selected.includes(p.nip_baru));
    const toggleAll = () => setSelected(allSelected ? [] : rows.map((p) => p.nip_baru));
    const toggleOne = (nip) => setSelected((prev) => (prev.includes(nip) ? prev.filter((x) => x !== nip) : [...prev, nip]));

    const openForm = (nip, item = null) => {
        setFormNip(nip);
        setFormSlug(item?.slug || null);
        setForm(
            item
                ? {
                      jenis: item.jenis || 'lainnya',
                      judul: item.judul || '',
                      tanggal_mulai: item.tanggal_mulai,
                      tanggal_selesai: item.tanggal_selesai,
                      waktu_mulai: item.waktu_mulai || '',
                      waktu_selesai: item.waktu_selesai || '',
                      lokasi: item.lokasi || '',
                      keterangan: item.keterangan || '',
                  }
                : { ...EMPTY_FORM, tanggal_mulai: filters.from, tanggal_selesai: filters.from }
        );
        setFormOpen(true);
    };

    const openTambah = () => {
        if (!isAktivitasAdmin) {
            if (selected.length === 1 && !canManagePegawai(selected[0])) {
                showAlert.error('Anda hanya dapat menambah kegiatan untuk diri sendiri.');
                return;
            }
            if (!userNipBaru) {
                showAlert.error('NIP akun Anda tidak ditemukan.');
                return;
            }
            setDetail(null);
            openForm(userNipBaru);
            return;
        }
        if (selected.length !== 1) {
            showAlert.error('Pilih tepat satu pegawai pada tabel untuk menambah kegiatan.');
            return;
        }
        setDetail(null);
        openForm(selected[0]);
    };

    const openDownloadQr = () => {
        const qs = filters.satuan_kerja_kode ? `?satuan_kerja_kode=${filters.satuan_kerja_kode}` : '';
        navigate(`/aktivitas/cetak-qr${qs}`, {
            state: selected.length > 0 ? { selectedNips: selected } : undefined,
        });
    };

    const loadDetail = useCallback(async (nip, range) => {
        setDetailLoading(true);
        try {
            const res = await getAktivitasPegawai(nip, range);
            setDetail(res.data);
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal memuat detail aktivitas pegawai.'));
        } finally {
            setDetailLoading(false);
        }
    }, []);

    const openDetail = (nip) => {
        const range = { from: filters.from || firstOfMonth, to: filters.to || today };
        setDetailRange(range);
        setDetail({ pegawai: { nip_baru: nip }, aktivitas: [] });
        loadDetail(nip, range);
    };

    const saveForm = async (e) => {
        e.preventDefault();
        setSaving(true);
        const payload = {
            ...form,
            nip_baru: formNip,
            waktu_mulai: form.waktu_mulai || null,
            waktu_selesai: form.waktu_selesai || null,
            lokasi: form.lokasi || null,
            keterangan: form.keterangan || null,
        };
        try {
            const res = formSlug ? await updateKegiatan(formSlug, payload) : await createKegiatan(payload);
            showAlert.success(res.message || 'Kegiatan berhasil disimpan.');
            setFormOpen(false);
            void invalidateList();
            if (detail?.pegawai?.nip_baru === formNip) loadDetail(formNip, detailRange);
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal menyimpan kegiatan.'));
        } finally {
            setSaving(false);
        }
    };

    const removeKegiatan = async (item) => {
        const confirm = await showAlert.confirm(
            'Hapus Kegiatan?',
            `Apakah Anda yakin ingin menghapus kegiatan "${item.judul}"?`,
            'Ya, Hapus'
        );
        if (!confirm.isConfirmed) return;

        try {
            await deleteKegiatan(item.slug);
            showAlert.success('Kegiatan berhasil dihapus.');
            void invalidateList();
            if (detail?.pegawai?.nip_baru) loadDetail(detail.pegawai.nip_baru, detailRange);
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal menghapus kegiatan.'));
        }
    };

    const regenerate = async () => {
        const confirm = await showAlert.confirm(
            'Buat Ulang QR Code?',
            'QR lama yang sudah tercetak tidak akan berlaku lagi. Lanjutkan?',
            'Ya, Buat Ulang'
        );
        if (!confirm.isConfirmed) return;

        try {
            const res = await regenerateAktivitasToken(detail.pegawai.nip_baru);
            const nextToken = res.data?.aktivitas_token ?? res.aktivitas_token;
            setDetail((prev) => ({ ...prev, pegawai: { ...prev.pegawai, aktivitas_token: nextToken } }));
            void invalidateList();
            showAlert.success('QR Code berhasil dibuat ulang.');
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal membuat ulang QR Code.'));
        }
    };

    const publicUrl = detail?.pegawai?.aktivitas_token ? buildAktivitasPublicUrl(detail.pegawai.aktivitas_token) : '';

    const downloadQr = () => {
        const canvas = qrWrapRef.current?.querySelector('canvas');
        if (!canvas) return;
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `qr-aktivitas-${detail.pegawai.nip_baru}.png`;
        link.click();
    };

    const copyQr = () => {
        navigator.clipboard?.writeText(publicUrl);
        showAlert.success('Tautan publik berhasil disalin.');
    };

    const updateFormField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

    const exportExcel = async () => {
        setExporting(true);
        try {
            const count = await exportAktivitasToExcel(filters);
            showAlert.success(`Berhasil mengekspor aktivitas ${count} pegawai ke Excel.`);
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal mengekspor data aktivitas ke Excel.'));
        } finally {
            setExporting(false);
        }
    };

    return {
        canChooseSatker,
        canManagePegawai,
        loading,
        exporting,
        exportExcel,
        summary,
        rows,
        meta,
        page,
        setPage,
        filters,
        changeFilters,
        searchInput,
        setSearchInput,
        satkerOptions,
        satkerLoading,
        selected,
        allSelected,
        toggleAll,
        toggleOne,
        refetch,
        openTambah,
        openDownloadQr,
        detail,
        setDetail,
        detailRange,
        setDetailRange,
        detailLoading,
        loadDetail,
        openDetail,
        qrWrapRef,
        publicUrl,
        downloadQr,
        copyQr,
        regenerate,
        formOpen,
        setFormOpen,
        formSlug,
        form,
        saving,
        openForm,
        saveForm,
        removeKegiatan,
        updateFormField,
    };
};
