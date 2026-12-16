import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, AlertCircle, CalendarOff, RefreshCw } from 'lucide-react';
import { AktivitasCard, tipeStyle, tipeLabel } from '../../components/aktivitas/AktivitasList';
import { useAktivitasPublic, buildFotoSrc, formatDayHeader, formatJabatanRingkas } from './hooks/useAktivitasPublic';
import PegawaiAvatar from './components/PegawaiAvatar';
import AktivitasPublicDirectory from './components/AktivitasPublicDirectory';
import AktivitasPublicNavbar from './components/AktivitasPublicNavbar';
import { ScanQrModal, PilihBulanModal, TentangAktivitasModal } from './components/AktivitasPublicModals';
import logo from '../../assets/img/gawi.png';

const EmptyState = ({ text }) => (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white/60 px-4 py-10 text-center">
        <span className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <CalendarOff size={20} />
        </span>
        <p className="text-sm text-gray-500">{text}</p>
    </div>
);

/**
 * Halaman publik (tanpa login) untuk menampilkan jadwal aktivitas pegawai hasil scan QR.
 */
const AktivitasPublic = () => {
    const navigate = useNavigate();
    const state = useAktivitasPublic();
    const [activeModal, setActiveModal] = useState(null);
    const first = state.pada[0];
    const firstStyle = first ? tipeStyle(first) : null;
    const isCurrentMonth = state.tanggal.slice(0, 7) === state.today.slice(0, 7);

    const handleQrScanSuccess = (scannedToken) => {
        setActiveModal(null);
        navigate(`/aktivitas-public/${scannedToken}`);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <AktivitasPublicNavbar
                tanggal={state.tanggal}
                today={state.today}
                isToday={state.isToday}
                dateLabel={state.dateLabel}
                dateShort={state.dateShort}
                dateInputRef={state.dateInputRef}
                onChangeTanggal={state.setTanggal}
                onOpenDrawer={() => state.setDrawer(true)}
                onOpenScanQr={() => setActiveModal('scan')}
                onOpenPilihBulan={() => setActiveModal('bulan')}
                onOpenTentang={() => setActiveModal('tentang')}
            />

            <div className="mx-auto flex max-w-6xl">
                {/* Sidebar desktop */}
                <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-80 shrink-0 border-r border-gray-200 bg-white lg:block">
                    <AktivitasPublicDirectory
                        list={state.dir.list}
                        loading={state.dir.loading}
                        error={state.dir.error}
                        currentToken={state.token}
                        tanggal={state.isToday ? '' : state.tanggal}
                    />
                </aside>

                {/* Drawer mobile */}
                {state.drawer && (
                    <div className="fixed inset-0 z-40 lg:hidden">
                        <div className="absolute inset-0 bg-black/40" onClick={() => state.setDrawer(false)} />
                        <div className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-white shadow-2xl">
                            <div
                                className="flex items-center justify-between gap-2.5 bg-primary px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white shadow-sm"
                                style={{
                                    background: 'linear-gradient(to right, var(--color-primary, #f27f0d), var(--color-primary-hover, #d9700a))',
                                }}
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/95 p-1">
                                        <img src={logo} alt="Logo GAWI" className="h-full w-full object-contain" />
                                    </span>
                                    <p className="truncate text-sm font-extrabold uppercase tracking-wide text-white">
                                        Aktivitas Pegawai
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Tutup"
                                    onClick={() => state.setDrawer(false)}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 active:scale-90"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="min-h-0 flex-1">
                                <AktivitasPublicDirectory
                                    list={state.dir.list}
                                    loading={state.dir.loading}
                                    error={state.dir.error}
                                    currentToken={state.token}
                                    tanggal={state.isToday ? '' : state.tanggal}
                                    onNavigate={() => state.setDrawer(false)}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Konten utama */}
                <main className="min-w-0 flex-1 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
                    {state.firstLoad ? (
                        <div className="animate-pulse space-y-4">
                            <div className="h-36 rounded-3xl bg-gray-200" />
                            <div className="h-11 rounded-2xl bg-gray-200" />
                            <div className="h-24 rounded-2xl bg-gray-200" />
                        </div>
                    ) : state.error && !state.data ? (
                        <div className="mx-auto mt-6 max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
                            <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
                                <AlertCircle size={28} />
                            </span>
                            <p className="font-semibold text-gray-900">{state.error}</p>
                            <button
                                type="button"
                                onClick={() => state.refetch()}
                                className="mt-4 inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white active:scale-95"
                            >
                                <RefreshCw size={14} /> Coba lagi
                            </button>
                            <p className="mt-4 text-xs text-gray-400 lg:hidden">
                                Atau buka daftar pegawai lewat tombol menu di kiri atas.
                            </p>
                        </div>
                    ) : (
                        state.data && (
                            <div className={`mx-auto max-w-2xl transition-opacity ${state.fetching ? 'opacity-60' : ''}`}>
                                {/* Kartu profil pegawai */}
                                <section className="rounded-3xl bg-white p-4 shadow-lg shadow-gray-900/5">
                                    <div className="flex items-center gap-3.5">
                                        <PegawaiAvatar
                                            src={state.data.pegawai.foto_url || buildFotoSrc(state.token, state.data.pegawai.punya_foto)}
                                            nama={state.data.pegawai.nama}
                                            className="h-16 w-16 rounded-2xl text-lg shadow"
                                            fallbackClass="bg-primary text-white"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h2 className="break-words text-lg font-extrabold leading-tight text-gray-900">
                                                {state.data.pegawai.nama}
                                            </h2>
                                            {state.data.pegawai.nip_baru && (
                                                <p className="mt-0.5 text-xs font-medium text-gray-500">
                                                    NIP {state.data.pegawai.nip_baru}
                                                </p>
                                            )}
                                            <p className="mt-1 text-[13px] leading-snug text-gray-600">
                                                {formatJabatanRingkas(state.data.pegawai.jabatan)}
                                            </p>
                                            <p className="text-xs text-gray-400">{state.data.pegawai.satuan_kerja}</p>
                                        </div>
                                    </div>

                                    <div className={`mt-3.5 rounded-2xl px-3.5 py-2.5 ${first ? firstStyle.soft : 'bg-gray-100 text-gray-500'}`}>
                                        <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">
                                            {state.isToday ? 'Status hari ini' : `Status · ${state.dateShort}`}
                                        </p>
                                        <p className="break-words text-sm font-semibold leading-snug">
                                            {first
                                                ? `${tipeLabel(first)}: ${first.judul}${first.lokasi ? ` — ${first.lokasi}` : ''}`
                                                : 'Tidak ada aktivitas tercatat'}
                                        </p>
                                        {state.pada.length > 1 && (
                                            <p className="text-xs opacity-75">+{state.pada.length - 1} aktivitas lainnya</p>
                                        )}
                                    </div>
                                </section>

                                {/* Tab hari terpilih vs mendatang vs bulan ini */}
                                <div className="-mx-4 mt-4 bg-gray-50/90 px-4 py-2 backdrop-blur lg:sticky lg:top-16 lg:z-10">
                                    <div className="grid grid-cols-3 rounded-2xl bg-gray-200/70 p-1 text-xs sm:text-sm font-semibold">
                                        {[
                                            ['pada', `${state.isToday ? 'Hari ini' : 'Hari itu'} (${state.pada.length})`],
                                            ['setelah', `${state.isToday ? 'Mendatang' : 'Setelahnya'} (${state.setelahnya.length})`],
                                            ['bulan_ini', `${isCurrentMonth ? 'Bulan ini' : state.bulanLabel} (${state.bulanIni.length})`],
                                        ].map(([key, label]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => state.setTab(key)}
                                                className={`rounded-xl py-2.5 transition ${
                                                    state.tab === key ? 'bg-white text-primary shadow' : 'text-gray-500'
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <section className="mt-2 space-y-2.5">
                                    {state.tab === 'pada' ? (
                                        state.pada.length ? (
                                            state.pada.map((item, idx) => (
                                                <AktivitasCard key={`${item.tipe}-${idx}-${item.judul}`} item={item} />
                                            ))
                                        ) : (
                                            <EmptyState
                                                text={
                                                    state.isToday
                                                        ? 'Tidak ada aktivitas tercatat hari ini.'
                                                        : 'Tidak ada aktivitas tercatat pada tanggal ini.'
                                                }
                                            />
                                        )
                                    ) : state.tab === 'bulan_ini' ? (
                                        state.groupedBulanIni.length ? (
                                            state.groupedBulanIni.map(([date, list]) => (
                                                <div key={date} className="space-y-2.5">
                                                    <h3 className="pt-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                                                        {formatDayHeader(date, state.tanggal)}
                                                    </h3>
                                                    {list.map((item, idx) => (
                                                        <AktivitasCard key={`${item.tipe}-${idx}-${item.judul}`} item={item} />
                                                    ))}
                                                </div>
                                            ))
                                        ) : (
                                            <EmptyState text={`Tidak ada aktivitas tercatat pada bulan ${state.bulanLabel}.`} />
                                        )
                                    ) : state.grouped.length ? (
                                        state.grouped.map(([date, list]) => (
                                            <div key={date} className="space-y-2.5">
                                                <h3 className="pt-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                                                    {formatDayHeader(date, state.tanggal)}
                                                </h3>
                                                {list.map((item, idx) => (
                                                    <AktivitasCard key={`${item.tipe}-${idx}-${item.judul}`} item={item} />
                                                ))}
                                            </div>
                                        ))
                                    ) : (
                                        <EmptyState text="Belum ada jadwal dalam 30 hari setelah tanggal ini." />
                                    )}
                                </section>
                            </div>
                        )
                    )}
                </main>
            </div>

            <ScanQrModal
                isOpen={activeModal === 'scan'}
                onClose={() => setActiveModal(null)}
                onScanSuccess={handleQrScanSuccess}
            />
            <PilihBulanModal
                isOpen={activeModal === 'bulan'}
                onClose={() => setActiveModal(null)}
                initialTanggal={state.tanggal}
                onApply={state.selectMonth}
            />
            <TentangAktivitasModal
                isOpen={activeModal === 'tentang'}
                onClose={() => setActiveModal(null)}
                pegawai={state.data?.pegawai}
            />
        </div>
    );
};

export default AktivitasPublic;
