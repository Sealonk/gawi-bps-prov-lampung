import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronDown } from 'lucide-react';
import PegawaiAvatar from './PegawaiAvatar';
import { buildFotoSrc, formatJabatanRingkas } from '../hooks/useAktivitasPublic';

/**
 * Direktori pegawai per satuan kerja pada sidebar/drawer halaman publik aktivitas.
 */
const AktivitasPublicDirectory = ({ list, loading, error, currentToken, tanggal, onNavigate }) => {
    const [query, setQuery] = useState('');
    const [openSatker, setOpenSatker] = useState({});
    const activeRef = useRef(null);

    const keyword = query.trim().toLowerCase();
    const groups = useMemo(() => {
        const map = new Map();
        list.forEach((pegawai) => {
            if (keyword && !`${pegawai.nama} ${pegawai.nip_baru} ${pegawai.jabatan || ''}`.toLowerCase().includes(keyword)) {
                return;
            }
            const key = pegawai.satker_kode || '-';
            if (!map.has(key)) map.set(key, { kode: key, nama: pegawai.satker, items: [] });
            map.get(key).items.push(pegawai);
        });
        return [...map.values()].sort((a, b) => a.kode.localeCompare(b.kode));
    }, [list, keyword]);

    const currentSatker = list.find((p) => p.token === currentToken)?.satker_kode || '-';
    // Satker pegawai aktif terbuka secara default; saat mencari, semua grup terbuka
    const isOpen = (kode) => keyword !== '' || (openSatker[kode] ?? kode === currentSatker);

    useEffect(() => {
        activeRef.current?.scrollIntoView({ block: 'nearest' });
    }, [list.length, currentToken]);

    return (
        <div className="flex h-full flex-col">
            <div className="border-b border-gray-100 px-3 pt-3 pb-2.5">
                <div className="relative">
                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari nama, NIP, atau jabatan..."
                        className="h-8 w-full rounded-lg border border-gray-200 bg-gray-50 py-1.5 pl-8 pr-2.5 text-xs text-gray-900 placeholder:text-gray-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                </div>
                {!loading && !error && (
                    <p className="mt-1.5 text-[11px] text-gray-400">
                        {groups.reduce((total, g) => total + g.items.length, 0)} pegawai · {groups.length} satuan kerja
                    </p>
                )}
                <p className="mt-2 text-xs font-bold text-gray-800">Daftar Pegawai</p>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain pb-6">
                {loading && (
                    <div className="space-y-2 p-3">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div key={i} className="h-12 animate-pulse rounded-xl bg-gray-100" />
                        ))}
                    </div>
                )}
                {error && <p className="p-4 text-center text-sm text-gray-500">{error}</p>}
                {!loading && !error && groups.length === 0 && (
                    <p className="p-6 text-center text-sm text-gray-400">Pegawai tidak ditemukan.</p>
                )}

                {groups.map((group) => {
                    const open = isOpen(group.kode);
                    return (
                        <div key={group.kode}>
                            <button
                                type="button"
                                onClick={() => setOpenSatker((prev) => ({ ...prev, [group.kode]: !open }))}
                                className="sticky top-0 z-[1] flex w-full items-center gap-2 border-b border-gray-100 bg-gray-50/95 px-3 py-2 text-left backdrop-blur"
                            >
                                <ChevronDown
                                    size={14}
                                    className={`shrink-0 text-gray-400 transition-transform ${open ? '' : '-rotate-90'}`}
                                />
                                <span className="min-w-0 flex-1 truncate text-[11px] font-bold uppercase tracking-wide text-gray-500">
                                    {group.kode} · {group.nama}
                                </span>
                                <span className="rounded-full bg-gray-200 px-1.5 text-[10px] font-semibold text-gray-600">
                                    {group.items.length}
                                </span>
                            </button>
                            {open && (
                                <ul>
                                    {group.items.map((pegawai) => {
                                        const active = pegawai.token === currentToken;
                                        return (
                                            <li key={pegawai.token}>
                                                <Link
                                                    ref={active ? activeRef : null}
                                                    to={`/aktivitas-public/${pegawai.token}${tanggal ? `?tanggal=${tanggal}` : ''}`}
                                                    onClick={onNavigate}
                                                    className={`flex items-center gap-3 px-3 py-2.5 transition ${
                                                        active
                                                            ? 'bg-primary/10 ring-1 ring-inset ring-primary/25'
                                                            : 'active:bg-gray-100 lg:hover:bg-gray-50'
                                                    }`}
                                                >
                                                    <PegawaiAvatar
                                                        src={buildFotoSrc(pegawai.token, pegawai.punya_foto)}
                                                        nama={pegawai.nama}
                                                        className={`h-9 w-9 rounded-xl text-xs ${active ? 'ring-2 ring-primary' : ''}`}
                                                        fallbackClass={
                                                            active ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                                                        }
                                                    />
                                                    <span className="min-w-0 flex-1">
                                                        <span
                                                            className={`block truncate text-sm ${
                                                                active ? 'font-bold text-primary' : 'font-semibold text-gray-800'
                                                            }`}
                                                        >
                                                            {pegawai.nama}
                                                        </span>
                                                        <span className="block truncate text-[11px] text-gray-400">
                                                            {formatJabatanRingkas(pegawai.jabatan)}
                                                        </span>
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AktivitasPublicDirectory;
