import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, QrCode, Search, FileDown, Image as ImageIcon, Download, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { AKTIVITAS_SUPERADMIN_ROLES } from '../../constants/roles';
import Layout from '../../components/layout/Layout';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import SearchableSelect from '../../components/ui/SearchableSelect';
import { satkerLookupQuery } from '../../services/satuanKerjaService';
import { getAktivitasTokens, buildAktivitasPublicUrl } from '../../services/aktivitasService';
import { showAlert } from '../../lib/sweetalert';
import { formatErrorMessage } from '../../utils/errorHandler';
import {
    downloadBulkQrPdf,
    downloadBulkQrPng,
    downloadSingleQrPng,
} from './utils/downloadAktivitasQr';

/**
 * Halaman unduh QR Code Aktivitas Pegawai dalam format PDF maupun gambar PNG.
 */
const AktivitasCetakQr = () => {
    const { user } = useAuth();
    const location = useLocation();
    const canChooseSatker = checkRole(user, AKTIVITAS_SUPERADMIN_ROLES);
    const userSatkerKode = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
    const [searchParams, setSearchParams] = useSearchParams();
    const satker = canChooseSatker ? (searchParams.get('satuan_kerja_kode') || '') : userSatkerKode;

    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedNips, setSelectedNips] = useState(() =>
        Array.isArray(location.state?.selectedNips) ? location.state.selectedNips : []
    );
    const [downloading, setDownloading] = useState(false);

    // Debounce input pencarian 400ms agar tidak memicu request berulang
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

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

    const { data: list = [], isFetching: loading, error, errorUpdatedAt } = useQuery({
        queryKey: ['aktivitas', 'tokens', { search: debouncedSearch || undefined, satuan_kerja_kode: satker || undefined }],
        queryFn: async () => {
            const res = await getAktivitasTokens({
                search: debouncedSearch || undefined,
                satuan_kerja_kode: satker || undefined,
            });
            return res.data || [];
        },
        staleTime: 60_000,
    });

    useEffect(() => {
        if (error) showAlert.error(formatErrorMessage(error, 'Gagal memuat daftar QR pegawai.'));
    }, [error, errorUpdatedAt]);

    const displayedList = useMemo(() => {
        if (selectedNips.length === 0) return list;
        const set = new Set(selectedNips.map(String));
        return list.filter((p) => set.has(String(p.nip_baru)));
    }, [list, selectedNips]);

    const fileBase = satker ? `satker-${satker}` : 'semua-pegawai';

    const handleDownloadPdf = async () => {
        if (displayedList.length === 0) {
            showAlert.error('Tidak ada data QR pegawai untuk diunduh.');
            return;
        }
        setDownloading(true);
        try {
            await downloadBulkQrPdf(
                displayedList,
                (p) => buildAktivitasPublicUrl(p.aktivitas_token),
                fileBase
            );
            showAlert.success(`Berhasil mengunduh PDF QR Code (${displayedList.length} pegawai).`);
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal membuat file PDF QR Code.'));
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadPng = async () => {
        if (displayedList.length === 0) {
            showAlert.error('Tidak ada data QR pegawai untuk diunduh.');
            return;
        }
        setDownloading(true);
        try {
            await downloadBulkQrPng(
                displayedList,
                (p) => buildAktivitasPublicUrl(p.aktivitas_token),
                fileBase
            );
            showAlert.success(`Berhasil mengunduh gambar PNG QR Code (${displayedList.length} pegawai).`);
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal membuat file PNG QR Code.'));
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadOne = async (pegawai) => {
        try {
            await downloadSingleQrPng(pegawai, buildAktivitasPublicUrl(pegawai.aktivitas_token));
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal mengunduh gambar QR pegawai.'));
        }
    };

    return (
        <Layout>
            <PageLoading visible={loading || downloading} />
            <div className="space-y-4">
                <PageHeader
                    icon={<QrCode size={22} />}
                    title="Download QR Code Aktivitas"
                    subtitle="Unduh kartu QR Code halaman publik aktivitas pegawai dalam format PDF atau gambar PNG."
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Aktivitas', to: '/aktivitas' },
                        { label: 'Download QR', to: '#' },
                    ]}
                />

                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-700 dark:bg-gray-800">
                    <Link to="/aktivitas">
                        <Button type="button" variant="secondary" leftIcon={<ArrowLeft size={16} />}>
                            Kembali
                        </Button>
                    </Link>
                    <div className="w-72">
                        <SearchableSelect
                            options={satkerOptions}
                            value={satker}
                            loading={satkerLoading}
                            disabled={!canChooseSatker}
                            placeholder="Semua satuan kerja"
                            onChange={(val) => setSearchParams(val ? { satuan_kerja_kode: val } : {})}
                        />
                    </div>
                    <div className="w-64">
                        <Input
                            placeholder="Cari nama atau NIP..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            leftIcon={<Search size={16} />}
                        />
                    </div>
                    <Button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={downloading || displayedList.length === 0}
                        leftIcon={<FileDown size={16} />}
                    >
                        Download PDF
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleDownloadPng}
                        disabled={downloading || displayedList.length === 0}
                        leftIcon={<ImageIcon size={16} />}
                    >
                        Download PNG
                    </Button>
                    <span className="ml-auto text-sm font-medium text-gray-500 dark:text-gray-400">
                        {displayedList.length} pegawai
                    </span>
                </div>

                {selectedNips.length > 0 && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-900/20 dark:text-emerald-200">
                        <span>Menampilkan {displayedList.length} pegawai terpilih dari tabel Aktivitas.</span>
                        <button
                            type="button"
                            onClick={() => setSelectedNips([])}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                        >
                            <X size={13} />
                            Tampilkan Semua
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {displayedList.map((pegawai) => (
                        <div
                            key={pegawai.nip_baru}
                            className="flex flex-col items-center rounded-xl border border-gray-200 bg-white p-3.5 text-center text-gray-900 shadow-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        >
                            <div className="rounded-lg bg-white p-2">
                                <QRCodeSVG
                                    value={buildAktivitasPublicUrl(pegawai.aktivitas_token)}
                                    size={140}
                                    marginSize={1}
                                    className="mx-auto"
                                />
                            </div>
                            <p className="mt-2 text-sm font-semibold leading-tight">{pegawai.nama}</p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">{pegawai.nip_baru}</p>
                            <button
                                type="button"
                                onClick={() => handleDownloadOne(pegawai)}
                                className="mt-2.5 inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-300"
                            >
                                <Download size={12} />
                                PNG
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </Layout>
    );
};

export default AktivitasCetakQr;
