import React from 'react';
import { Plane, Users, CalendarCheck, MapPin, Clock, FileText, Pencil, Trash2 } from 'lucide-react';
import { TIPE_LABEL } from '../../services/aktivitasService';
import { formatTanggalIndo } from '../../lib/dateUtils';

export const TIPE_STYLE = {
    perjalanan_dinas: {
        icon: Plane,
        bar: 'bg-blue-500',
        soft: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    },
    // Surat tugas tanpa pembebanan biaya (Penugasan)
    perjalanan_dinas_tanpa_biaya: {
        icon: FileText,
        bar: 'bg-violet-500',
        soft: 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
    },
    rapat: {
        icon: Users,
        bar: 'bg-amber-500',
        soft: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    },
    kegiatan: {
        icon: CalendarCheck,
        bar: 'bg-emerald-500',
        soft: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    },
};

/** Memformat rentang tanggal aktivitas menggunakan helper terpusat dateUtils. */
export const formatTanggal = (mulai, selesai) =>
    !selesai || mulai === selesai
        ? formatTanggalIndo(mulai)
        : `${formatTanggalIndo(mulai)} – ${formatTanggalIndo(selesai)}`;

const isTanpaBiaya = (item) => item.tipe === 'perjalanan_dinas' && item.pembebanan === false;

export const tipeStyle = (item) =>
    TIPE_STYLE[isTanpaBiaya(item) ? 'perjalanan_dinas_tanpa_biaya' : item.tipe] || TIPE_STYLE.kegiatan;

export const tipeLabel = (item) => {
    if (item.tipe === 'kegiatan' && item.jenis) return item.jenis.toUpperCase();
    if (isTanpaBiaya(item)) return 'Penugasan';
    if (item.tipe === 'perjalanan_dinas' && item.pembebanan === true) return 'Perjalanan Dinas';
    return TIPE_LABEL[item.tipe];
};

const InfoRow = ({ icon: Icon, children }) => (
    <p className="flex items-start gap-2 text-[13px] leading-snug text-gray-600 dark:text-gray-300">
        <Icon size={14} className="mt-0.5 shrink-0 text-gray-400" />
        <span className="min-w-0 break-words">{children}</span>
    </p>
);

/**
 * Kartu satuan untuk satu item aktivitas pegawai (perjalanan dinas, rapat, atau kegiatan lain).
 */
export const AktivitasCard = ({ item, onEdit, onDelete }) => {
    const style = tipeStyle(item);
    const Icon = style.icon;
    const isMultiDay = item.tanggal_selesai && item.tanggal_selesai !== item.tanggal_mulai;

    return (
        <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <span className={`absolute inset-y-0 left-0 w-1.5 ${style.bar}`} />
            <div className="p-3.5 pl-5">
                <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.soft}`}>
                        <Icon size={12} />
                        {tipeLabel(item)}
                    </span>
                    {item.peran && <span className="text-[11px] font-medium text-gray-400">{item.peran}</span>}
                </div>

                <p className="mt-1.5 text-[15px] font-semibold leading-snug text-gray-900 dark:text-white break-words">
                    {item.judul}
                </p>

                <div className="mt-2 space-y-1">
                    {(isMultiDay || item.waktu_mulai) && (
                        <InfoRow icon={item.waktu_mulai ? Clock : CalendarCheck}>
                            {isMultiDay && (
                                <>
                                    {formatTanggal(item.tanggal_mulai, item.tanggal_selesai)}
                                    {item.waktu_mulai ? ' · ' : ''}
                                </>
                            )}
                            {item.waktu_mulai && (
                                <>
                                    {item.waktu_mulai}
                                    {item.waktu_selesai ? ` – ${item.waktu_selesai}` : ''} WIB
                                </>
                            )}
                        </InfoRow>
                    )}
                    {item.lokasi && <InfoRow icon={MapPin}>{item.lokasi}</InfoRow>}
                    {item.keterangan && (
                        <InfoRow icon={FileText}>
                            <span className="whitespace-pre-line">{item.keterangan}</span>
                        </InfoRow>
                    )}
                    {item.referensi && item.tipe === 'perjalanan_dinas' && (
                        <p className="pl-6 text-[11px] text-gray-400">No. Surat: {item.referensi}</p>
                    )}
                </div>

                {item.tipe === 'kegiatan' && (onEdit || onDelete) && (
                    <div className="mt-2.5 flex items-center gap-3 pl-0.5">
                        {onEdit && (
                            <button
                                type="button"
                                onClick={() => onEdit(item)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                            >
                                <Pencil size={12} />
                                Ubah
                            </button>
                        )}
                        {onDelete && (
                            <button
                                type="button"
                                onClick={() => onDelete(item)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                            >
                                <Trash2 size={12} />
                                Hapus
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

/**
 * Daftar kartu aktivitas (digunakan di modal detail admin dan halaman publik).
 */
const AktivitasList = ({ items = [], emptyText = 'Tidak ada aktivitas.', onEdit, onDelete }) => {
    if (!items.length) {
        return <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">{emptyText}</p>;
    }

    return (
        <div className="space-y-2.5">
            {items.map((item, idx) => (
                <AktivitasCard
                    key={`${item.tipe}-${item.slug || idx}-${item.judul}-${item.tanggal_mulai}`}
                    item={item}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
};

export default AktivitasList;
