import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Pagination from '../../components/ui/Pagination';
import ActionDropdown from '../../components/ui/ActionDropdown';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import { 
    Search, 
    ChevronUp, 
    ChevronDown, 
    Database, 
    Download, 
    RotateCcw, 
    Trash2, 
    HardDrive, 
    AlertTriangle, 
    CheckCircle, 
    XCircle, 
    RefreshCw,
    Upload,
    Archive,
    Layers,
    FileSpreadsheet,
    Calendar
} from 'lucide-react';
import { getBackups, createBackup, restoreBackup, deleteBackup, downloadBackup, uploadBackup } from '../../services/backupService';
import { showAlert } from '../../lib/sweetalert';

const formatBytes = (bytes, decimals = 2) => {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)).toLocaleString('id-ID') + ' ' + sizes[i];
};

const parseJakartaDate = (str) => {
    if (!str) return null;
    const m = String(str).match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const h = Number(m[4]);
    const mi = Number(m[5]);
    const s = Number(m[6]);
    return new Date(Date.UTC(y, mo, d, h - 7, mi, s));
};

const getBackupDate = (item) => {
    if (item.created_at) {
        const d = parseJakartaDate(item.created_at);
        if (d && !isNaN(d.getTime())) return d;
    }
    if (item.last_modified) {
        const d = parseJakartaDate(item.last_modified);
        if (d && !isNaN(d.getTime())) return d;
    }
    const match = item.filename?.match(/backup-(?:structure|database|gawi-data)-(\d{4})-(\d{2})-(\d{2})[-_]?(\d{2})(\d{2})?(\d{2})?/);
    if (match) {
        const y = Number(match[1]);
        const mo = Number(match[2]) - 1;
        const d = Number(match[3]);
        const h = Number(match[4] || 0);
        const mi = Number(match[5] || 0);
        const s = Number(match[6] || 0);
        return new Date(Date.UTC(y, mo, d, h - 7, mi, s));
    }
    return null;
};

const BackupRestore = () => {
    // State
    const [data, setData] = useState([]);
    const [summary, setSummary] = useState(null);
    const [activeTab, setActiveTab] = useState('all');
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState({ key: 'created_at', order: 'desc' });
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        lastPage: 1
    });

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState('create'); // 'create', 'restore', 'delete'
    const [selectedBackup, setSelectedBackup] = useState(null);

    // File input ref for upload
    const fileInputRef = useRef(null);

    const openModal = (type, backup = null) => {
        setModalType(type);
        setSelectedBackup(backup);
        setIsModalOpen(true);
    };

    const fetchBackups = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getBackups({ 
                page: pagination.page, 
                limit: pagination.limit, 
                search, 
                sort: sort.key, 
                order: sort.order 
            });
            
            const top = res.data || res;
            setSummary(top?.summary || top?.data?.summary || null);
            let meta = null;
            let items = [];
            if (Array.isArray(top)) {
                items = top;
            } else if (top && Array.isArray(top.data)) {
                items = top.data;
                meta = top.meta || top.pagination || null;
            } else if (top && top.data && Array.isArray(top.data.data)) {
                items = top.data.data;
                meta = top.data;
            }

            if (meta && (meta.current_page || meta.total || meta.last_page)) {
                setPagination(prev => ({
                    ...prev,
                    total: meta.total ?? items.length,
                    page: meta.current_page || prev.page,
                    limit: meta.per_page || prev.limit,
                    lastPage: meta.last_page || Math.ceil((meta.total ?? items.length) / (meta.per_page || prev.limit))
                }));
                setData(items);
            } else {
                // Client-side pagination logic
                const filtered = items.filter(item =>
                    item.filename?.toLowerCase().includes(search.toLowerCase())
                );
                
                filtered.sort((a, b) => {
                    const aVal = a[sort.key];
                    const bVal = b[sort.key];
                    if (sort.order === 'asc') return aVal > bVal ? 1 : -1;
                    return aVal < bVal ? 1 : -1;
                });

                setPagination(prev => ({ ...prev, total: filtered.length }));
                const start = (pagination.page - 1) * pagination.limit;
                setData(filtered.slice(start, start + pagination.limit));
            }
        } catch (error) {
            console.error('Failed to fetch backups', error);
            setData([]);
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.limit, search, sort]);

    useEffect(() => {
        fetchBackups();
    }, [fetchBackups]);

    // Handlers
    const handleSort = (key) => {
        setSort(prev => ({
            key,
            order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
        }));
    };

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    /** Ganti tab pill ringkasan dan reset halaman ke 1 */
    const handleTabChange = (key) => {
        setActiveTab(key);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    // Hitung ringkasan arsip backup (prioritaskan summary backend, fallback lokal)
    const { summaryPillItems, displayedData } = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const isThisMonth = (item) => {
            const d = getBackupDate(item);
            return d && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        };
        const isZipArchive = (item) => item.type === 'zip' || item.filename?.toLowerCase().endsWith('.zip');
        const hasMedia = (item) => Number(item.total_storage_files || 0) > 0;

        const filtered = data.filter((item) => {
            if (activeTab === 'this_month') return isThisMonth(item);
            if (activeTab === 'zip') return isZipArchive(item);
            if (activeTab === 'with_storage') return hasMedia(item);
            return true;
        });

        const pills = [
            {
                key: 'all',
                label: 'Semua Backup',
                count: summary?.total ?? pagination.total ?? data.length,
                icon: <Database size={14} />,
                variant: 'emerald',
            },
            {
                key: 'this_month',
                label: 'Bulan Ini',
                count: summary?.this_month ?? data.filter(isThisMonth).length,
                icon: <Calendar size={14} />,
                variant: 'blue',
            },
            {
                key: 'zip',
                label: 'Arsip ZIP',
                count: summary?.zip ?? data.filter(isZipArchive).length,
                icon: <Archive size={14} />,
                variant: 'teal',
            },
            {
                key: 'with_storage',
                label: 'Dengan Media',
                count: summary?.with_storage ?? data.filter(hasMedia).length,
                icon: <HardDrive size={14} />,
                variant: 'violet',
            },
        ];

        return { summaryPillItems: pills, displayedData: filtered };
    }, [data, activeTab, summary, pagination.total]);

    const handleCreateBackup = async () => {
        try {
            setActionLoading(true);
            setIsModalOpen(false);
            const res = await createBackup({});
            showAlert.success(res.data?.message || 'Proses backup berhasil dibuat dan disimpan di server');
            fetchBackups();
        } catch (error) {
            showAlert.error(error.response?.data?.message || 'Gagal membuat backup');
        } finally {
            setActionLoading(false);
        }
    };

    const handleRestore = async () => {
        if (!selectedBackup) return;
        try {
            setActionLoading(true);
            setIsModalOpen(false);
            const res = await restoreBackup(selectedBackup.filename);
            showAlert.success(res.data?.message || 'Proses restore berhasil! Seluruh data telah dipulihkan.');
            fetchBackups();
        } catch (error) {
            showAlert.error(error.response?.data?.message || 'Gagal melakukan restore');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedBackup) return;
        try {
            setActionLoading(true);
            await deleteBackup(selectedBackup.filename);
            showAlert.success('Berkas backup berhasil dihapus dari server');
            setIsModalOpen(false);
            fetchBackups();
        } catch (error) {
            showAlert.error(error.response?.data?.message || 'Gagal menghapus file backup');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDownload = async (item) => {
        try {
            const response = await downloadBackup(item.filename);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', item.filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch {
            showAlert.error('Gagal mengunduh backup');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.zip')) {
            showAlert.error('Harap pilih berkas arsip berformat .zip');
            e.target.value = '';
            return;
        }

        try {
            setActionLoading(true);
            const res = await uploadBackup(file);
            showAlert.success(res.data?.message || `File ${file.name} berhasil diunggah ke server!`);
            fetchBackups();
        } catch (error) {
            showAlert.error(error.response?.data?.message || 'Gagal mengunggah file backup ke server');
        } finally {
            setActionLoading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const actionDropdownItems = [
        {
            label: 'Buat Cadangan Baru (.zip)',
            icon: <Database size={16} />,
            onClick: () => openModal('create')
        },
        {
            label: 'Unggah File Backup (.zip)',
            icon: <Upload size={16} />,
            onClick: () => fileInputRef.current?.click()
        },
        { divider: true },
        {
            label: 'Muat Ulang Daftar',
            icon: <RefreshCw size={16} />,
            onClick: fetchBackups
        }
    ];

    return (
        <Layout>
            <PageLoading visible={loading || actionLoading} />
            <input
                type="file"
                ref={fileInputRef}
                accept=".zip"
                onChange={handleFileUpload}
                className="hidden"
            />
            <div className="space-y-6">
                <PageHeader
                    icon={<Database size={22} />}
                    title="Backup & Restore"
                    subtitle="Kelola cadangan data JSON terkompresi (.zip) dan pemulihan sistem secara aman."
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Pengaturan', to: '#' },
                        { label: 'Backup & Restore', to: '#' }
                    ]}
                />

                {/* Pill Ringkasan Arsip Backup */}
                <SummaryPillTabs
                    items={summaryPillItems}
                    activeKey={activeTab}
                    onChange={handleTabChange}
                />

                {/* Toolbar */}
                <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="relative w-full sm:w-72 h-10">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                        <input
                            type="text"
                            placeholder="Cari file arsip backup..."
                            value={search}
                            onChange={handleSearch}
                            className="w-full h-10 pl-10 pr-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white text-sm"
                        />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                        <Button 
                            variant="outline" 
                            onClick={() => fileInputRef.current?.click()} 
                            className="flex items-center gap-2"
                        >
                            <Upload size={16} />
                            Unggah Backup (.zip)
                        </Button>
                        <Button 
                            onClick={() => openModal('create')} 
                            className="flex items-center gap-2"
                        >
                            <Database size={16} />
                            Buat Backup Baru
                        </Button>
                        <ActionDropdown items={actionDropdownItems} label="Opsi" />
                    </div>
                </div>

                <Card className="p-0 overflow-hidden">
                    {/* Table */}
                    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-100/90 dark:bg-gray-800 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                                <tr>
                                    <th className="px-4 py-3 font-semibold tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors" onClick={() => handleSort('filename')}>
                                        <div className="flex items-center gap-2">
                                            Nama File Arsip
                                            <span className="text-gray-400">
                                                {sort.key === 'filename' && (sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="px-4 py-3 font-semibold tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors" onClick={() => handleSort('created_at')}>
                                        <div className="flex items-center gap-2">
                                            Waktu Dibuat
                                            <span className="text-gray-400">
                                                {sort.key === 'created_at' && (sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="px-4 py-3 font-semibold tracking-wider">Ukuran</th>
                                    <th className="px-4 py-3 font-semibold tracking-wider">Konten / Ringkasan</th>
                                    <th className="px-4 py-3 font-semibold tracking-wider">Status</th>
                                    <th className="px-4 py-3 font-semibold tracking-wider text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, index) => (
                                        <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                                            <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></td>
                                            <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                                            <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div></td>
                                            <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div></td>
                                            <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div></td>
                                            <td className="px-4 py-3"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto"></div></td>
                                        </tr>
                                    ))
                                ) : displayedData.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <HardDrive size={32} className="text-gray-300" />
                                                <p className="font-medium">Tidak ada berkas backup ditemukan</p>
                                                <p className="text-xs text-gray-400">Klik tombol "Buat Backup Baru" untuk membuat cadangan data atau ubah filter aktif.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    displayedData.map((item, index) => {
                                        const backupDate = getBackupDate(item);
                                        return (
                                        <tr key={index} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                                                <div className="flex items-center gap-2">
                                                    <Archive size={18} className="text-amber-500 flex-shrink-0" />
                                                    <div className="flex flex-col">
                                                        <span className="font-mono text-xs sm:text-sm font-semibold">{item.filename}</span>
                                                        <span className="text-[11px] text-gray-400 font-sans">Multi-JSON ZIP Archive</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                                                {backupDate ? (
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-gray-800 dark:text-gray-200">
                                                            {backupDate.toLocaleDateString('id-ID', {
                                                                day: 'numeric', month: 'long', year: 'numeric',
                                                                timeZone: 'Asia/Jakarta'
                                                            })}
                                                        </span>
                                                        <span className="text-xs text-gray-500">
                                                            {backupDate.toLocaleTimeString('id-ID', {
                                                                hour: '2-digit', minute: '2-digit', second: '2-digit',
                                                                timeZone: 'Asia/Jakarta'
                                                            }).replace(/\./g, ':')} WIB
                                                        </span>
                                                    </div>
                                                ) : '-'}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 font-mono">
                                                <span className="bg-gray-100 dark:bg-gray-700/60 px-2 py-0.5 rounded text-xs font-semibold">
                                                    {formatBytes(item.size)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-sm">
                                                {item.total_tables ? (
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="font-medium text-blue-700 dark:text-blue-400 text-xs flex items-center gap-1">
                                                            <Layers size={13} />
                                                            {item.total_tables} Tabel
                                                        </span>
                                                        <span className="text-[11px] text-gray-500">
                                                            {Number(item.total_records || 0).toLocaleString('id-ID')} baris data
                                                        </span>
                                                        {item.total_storage_files ? (
                                                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                                                + {item.total_storage_files} berkas storage
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                        Arsip Data (.zip)
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-sm">
                                                {!item.status || item.status === 'success' ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                                                        <CheckCircle size={13} /> Tersimpan
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-50 dark:bg-red-950/30 dark:text-red-400 px-2 py-0.5 rounded-full">
                                                        <XCircle size={13} /> Gagal
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-center gap-1.5">
                                                    <Button
                                                        intent="view"
                                                        title="Unduh File ZIP"
                                                        onClick={() => handleDownload(item)}
                                                        className="p-1.5"
                                                    >
                                                        <Download size={16} />
                                                    </Button>
                                                    <Button
                                                        intent="verify"
                                                        title="Pulihkan Data (Restore)"
                                                        onClick={() => openModal('restore', item)}
                                                        className="p-1.5"
                                                    >
                                                        <RotateCcw size={16} />
                                                    </Button>
                                                    <Button
                                                        intent="delete"
                                                        title="Hapus dari Server"
                                                        onClick={() => openModal('delete', item)}
                                                        className="p-1.5"
                                                    >
                                                        <Trash2 size={16} />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="p-4 border-t border-gray-100 dark:border-gray-700/80">
                        <Pagination
                            pagination={pagination}
                            onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                        />
                    </div>
                </Card>

                {/* Modal Logic */}
                <Modal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    title={
                        modalType === 'create' ? 'Buat Cadangan Baru (Backup Data)' :
                        modalType === 'restore' ? 'Konfirmasi Pemulihan Data (Restore)' : 'Konfirmasi Hapus Cadangan'
                    }
                >
                    {modalType === 'create' && (
                        <div className="space-y-4">
                            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-200">
                                <p className="font-semibold mb-1">Cadangkan Seluruh Data Sistem ke File .ZIP</p>
                                <p className="text-xs text-blue-700 dark:text-blue-300">
                                    Sistem akan mengekspor seluruh data tabel ke dalam berkas-berkas JSON, mengompresnya menjadi satu arsip <strong>.zip</strong>, dan menyimpannya secara otomatis di server sehingga muncul di daftar riwayat.
                                </p>
                            </div>
                            <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
                                <div className="flex items-center gap-2">
                                    <CheckCircle size={15} className="text-green-600 flex-shrink-0" />
                                    <span>Format berkas: Arsip terkompresi ZIP (multiple <code>table.json</code> + <code>manifest.json</code>).</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <CheckCircle size={15} className="text-green-600 flex-shrink-0" />
                                    <span>Menyimpan seluruh database dan berkas media storage (foto dokumentasi, bukti PDF, aset BMN, dll).</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <CheckCircle size={15} className="text-green-600 flex-shrink-0" />
                                    <span>Berkas cadangan dapat diunduh kapan saja atau langsung dipulihkan melalui menu ini.</span>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 mt-5">
                                <Button variant="outline" onClick={() => setIsModalOpen(false)}>Batal</Button>
                                <Button onClick={handleCreateBackup} intent="submit" className="flex items-center gap-2">
                                    <Database size={16} />
                                    Mulai Proses Backup
                                </Button>
                            </div>
                        </div>
                    )}

                    {modalType === 'restore' && selectedBackup && (
                        <div className="space-y-4">
                            <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800 flex gap-3 text-amber-900 dark:text-amber-200">
                                <AlertTriangle className="flex-shrink-0 mt-0.5 text-amber-600" size={20} />
                                <div className="text-sm">
                                    <strong>Peringatan Penting Pemulihan!</strong>
                                    <p className="mt-1">
                                        Proses restore akan memperbarui data database dan menimpa rekaman yang ada dengan isi arsip:
                                    </p>
                                    <div className="font-mono text-xs bg-amber-100 dark:bg-amber-900/40 p-2 rounded mt-1.5 break-all font-semibold">
                                        {selectedBackup.filename}
                                    </div>
                                    {selectedBackup.total_tables && (
                                        <p className="text-xs mt-2 text-amber-800 dark:text-amber-300">
                                            Ringkasan isi: <strong>{selectedBackup.total_tables} tabel</strong> ({Number(selectedBackup.total_records || 0).toLocaleString('id-ID')} baris data).
                                        </p>
                                    )}
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Pastikan Anda yakin untuk melanjutkan pemulihan. Seluruh data yang ada saat ini akan digantikan sesuai kondisi pada berkas cadangan ini.
                            </p>
                            <div className="flex justify-end gap-2 mt-4">
                                <Button variant="outline" onClick={() => setIsModalOpen(false)}>Batal</Button>
                                <Button variant="danger" onClick={handleRestore} className="flex items-center gap-2">
                                    <RotateCcw size={16} />
                                    Ya, Pulihkan Data Sekarang
                                </Button>
                            </div>
                        </div>
                    )}

                    {modalType === 'delete' && selectedBackup && (
                        <div className="space-y-4">
                            <p className="text-gray-600 dark:text-gray-300 text-sm">
                                Apakah Anda yakin ingin menghapus berkas arsip backup <span className="font-mono font-semibold text-gray-900 dark:text-white">{selectedBackup.filename}</span> dari penyimpanan server?
                            </p>
                            <p className="text-xs text-gray-400">
                                Berkas yang dihapus tidak dapat dipulihkan kembali dari server, namun Anda dapat mengunggahnya ulang jika memiliki salinan cadangan di komputer Anda.
                            </p>
                            <div className="flex justify-end gap-2 mt-4">
                                <Button variant="outline" onClick={() => setIsModalOpen(false)}>Batal</Button>
                                <Button variant="danger" onClick={handleDelete} className="flex items-center gap-2">
                                    <Trash2 size={16} />
                                    Hapus Berkas
                                </Button>
                            </div>
                        </div>
                    )}
                </Modal>
            </div>
        </Layout>
    );
};

export default BackupRestore;
