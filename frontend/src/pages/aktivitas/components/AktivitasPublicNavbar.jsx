import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, CalendarRange, MoreVertical, QrCode, Info } from 'lucide-react';
import logo from '../../../assets/img/gawi.png';
import { addDaysIso, isValidIsoDate } from '../../../lib/dateUtils';

/**
 * Navbar sticky halaman publik aktivitas pegawai dengan tema dinamis server,
 * navigasi tanggal, serta menu titik tiga (Scan QRCode, Pilih Bulan, Tentang Aktivitas).
 */
const AktivitasPublicNavbar = ({
    tanggal,
    today,
    isToday,
    dateLabel,
    dateShort,
    dateInputRef,
    onChangeTanggal,
    onOpenDrawer,
    onOpenScanQr,
    onOpenPilihBulan,
    onOpenTentang,
}) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return undefined;
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [menuOpen]);

    const handleSelectAction = (callback) => {
        setMenuOpen(false);
        callback?.();
    };

    const renderDayNavButton = (delta, label) => (
        <button
            type="button"
            aria-label={label}
            onClick={() => onChangeTanggal(addDaysIso(tanggal, delta))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 active:scale-90"
        >
            {delta < 0 ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
        </button>
    );

    return (
        <nav
            className="sticky top-0 z-30 bg-primary pt-[env(safe-area-inset-top)] text-white shadow-md"
            style={{
                background: 'linear-gradient(to right, var(--color-primary, #f27f0d), var(--color-primary-hover, #d9700a))',
            }}
        >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 lg:h-16 lg:flex-nowrap lg:py-0">
                <button
                    type="button"
                    aria-label="Buka daftar pegawai"
                    onClick={onOpenDrawer}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm transition active:scale-90 lg:hidden"
                >
                    <img src={logo} alt="Menu GAWI" className="h-full w-full object-contain" />
                </button>
                <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 lg:flex">
                    <img src={logo} alt="Logo GAWI" className="h-full w-full object-contain" />
                </span>
                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-base font-extrabold uppercase tracking-wide text-white leading-tight sm:text-lg">
                        Aktivitas Pegawai
                    </h1>
                    <p className="hidden truncate text-xs font-medium text-white/80 sm:block lg:hidden">{dateLabel}</p>
                </div>

                {/* Navigasi tanggal */}
                <div className="order-last flex w-full items-center justify-between gap-2 lg:order-none lg:w-auto lg:justify-end">
                    {renderDayNavButton(-1, 'Hari sebelumnya')}
                    <div className="relative min-w-0 flex-1 lg:w-60 lg:flex-none">
                        <button
                            type="button"
                            onClick={() =>
                                dateInputRef.current?.showPicker
                                    ? dateInputRef.current.showPicker()
                                    : dateInputRef.current?.click()
                            }
                            className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-white/20 px-4 text-xs font-semibold transition hover:bg-white/30 sm:text-sm"
                        >
                            <CalendarDays size={15} className="shrink-0" />
                            <span className="truncate">{isToday ? `Hari ini · ${dateShort}` : dateShort}</span>
                        </button>
                        <input
                            ref={dateInputRef}
                            type="date"
                            value={tanggal}
                            onChange={(e) => isValidIsoDate(e.target.value) && onChangeTanggal(e.target.value)}
                            className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
                            tabIndex={-1}
                            aria-label="Pilih tanggal"
                        />
                    </div>
                    {renderDayNavButton(1, 'Hari berikutnya')}
                    {!isToday && (
                        <button
                            type="button"
                            onClick={() => onChangeTanggal(today)}
                            className="h-10 shrink-0 rounded-full bg-white px-3.5 text-xs font-bold text-primary active:scale-95"
                        >
                            Hari ini
                        </button>
                    )}
                </div>

                {/* Menu titik tiga di pojok kanan atas */}
                <div ref={menuRef} className="relative shrink-0">
                    <button
                        type="button"
                        aria-label="Menu lainnya"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 active:scale-90"
                    >
                        <MoreVertical size={20} />
                    </button>

                    {menuOpen && (
                        <div className="absolute right-0 mt-2 w-52 origin-top-right rounded-2xl border border-gray-100 bg-white py-1.5 text-gray-700 shadow-xl ring-1 ring-black/5">
                            <button
                                type="button"
                                onClick={() => handleSelectAction(onOpenScanQr)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition hover:bg-gray-50"
                            >
                                <QrCode size={16} className="text-primary shrink-0" />
                                <span>Scan QRCode</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSelectAction(onOpenPilihBulan)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition hover:bg-gray-50"
                            >
                                <CalendarRange size={16} className="text-primary shrink-0" />
                                <span>Pilih Bulan</span>
                            </button>
                            <div className="my-1 border-t border-gray-100" />
                            <button
                                type="button"
                                onClick={() => handleSelectAction(onOpenTentang)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition hover:bg-gray-50"
                            >
                                <Info size={16} className="text-primary shrink-0" />
                                <span>Tentang Aktivitas</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default AktivitasPublicNavbar;
