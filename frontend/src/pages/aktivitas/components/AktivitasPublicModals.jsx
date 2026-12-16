import React, { useEffect, useRef, useState } from 'react';
import { Camera, CalendarCheck, CheckCircle2, ImageUp, Info, QrCode, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import logo from '../../../assets/img/gawi.png';

const BULAN_OPTIONS = [
    { value: 1, label: 'Januari' },
    { value: 2, label: 'Februari' },
    { value: 3, label: 'Maret' },
    { value: 4, label: 'April' },
    { value: 5, label: 'Mei' },
    { value: 6, label: 'Juni' },
    { value: 7, label: 'Juli' },
    { value: 8, label: 'Agustus' },
    { value: 9, label: 'September' },
    { value: 10, label: 'Oktober' },
    { value: 11, label: 'November' },
    { value: 12, label: 'Desember' },
];

const AKTIVITAS_VERSION = '0.1.0';

/**
 * Ekstrak token aktivitas publik dari hasil scan QR Code (URL penuh atau token langsung).
 */
const extractTokenFromQr = (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) return null;

    const matchPath = trimmed.match(/\/aktivitas-public\/([A-Za-z0-9_-]+)/i);
    if (matchPath?.[1]) return matchPath[1];

    if (/^[A-Za-z0-9_-]{8,}$/.test(trimmed)) return trimmed;
    return null;
};

/**
 * Modal Scan QR Code aktivitas pegawai menggunakan kamera perangkat atau unggah gambar QR.
 */
export const ScanQrModal = ({ isOpen, onClose, onScanSuccess }) => {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const intervalRef = useRef(null);
    const fileInputRef = useRef(null);

    const [cameraError, setCameraError] = useState('');
    const [manualInput, setManualInput] = useState('');
    const [scanHint, setScanHint] = useState('Arahkan kamera ke QR Code pegawai GAWI');
    const [detectorSupported] = useState(
        () => typeof window !== 'undefined' && 'BarcodeDetector' in window
    );

    const stopCamera = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
    };

    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            return undefined;
        }

        let cancelled = false;
        setCameraError('');
        setManualInput('');

        const startCamera = async () => {
            if (!navigator.mediaDevices?.getUserMedia) {
                setCameraError('Kamera tidak tersedia pada browser ini. Anda dapat mengunggah foto QR atau menempel tautan.');
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'environment' } },
                    audio: false,
                });
                if (cancelled) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play().catch(() => {});
                }

                if (detectorSupported) {
                    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                    intervalRef.current = setInterval(async () => {
                        if (!videoRef.current || videoRef.current.readyState < 2) return;
                        try {
                            const codes = await detector.detect(videoRef.current);
                            if (codes.length > 0) {
                                const token = extractTokenFromQr(codes[0].rawValue);
                                if (token) {
                                    stopCamera();
                                    onScanSuccess(token);
                                } else {
                                    setScanHint('QR Code terdeteksi, namun bukan tautan Aktivitas Pegawai GAWI.');
                                }
                            }
                        } catch {
                            // Abaikan error sementara saat frame belum siap
                        }
                    }, 400);
                } else {
                    setScanHint('Browser tidak mendukung deteksi QR otomatis. Gunakan unggah gambar atau tempel tautan di bawah.');
                }
            } catch {
                setCameraError('Izin kamera ditolak atau perangkat tidak memiliki kamera.');
            }
        };

        startCamera();
        return () => {
            cancelled = true;
            stopCamera();
        };
    }, [isOpen, detectorSupported, onScanSuccess]);

    const handleUploadQrImage = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        if (!detectorSupported) {
            setCameraError('Browser ini belum mendukung pemindaian QR dari gambar. Silakan tempel tautan QR di bawah.');
            return;
        }
        try {
            const bitmap = await createImageBitmap(file);
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            const codes = await detector.detect(bitmap);
            const token = codes.length > 0 ? extractTokenFromQr(codes[0].rawValue) : null;
            if (token) {
                stopCamera();
                onScanSuccess(token);
            } else {
                setCameraError('QR Code Aktivitas Pegawai GAWI tidak ditemukan pada gambar tersebut.');
            }
        } catch {
            setCameraError('Gagal membaca gambar QR Code. Pastikan gambar jelas dan tidak terpotong.');
        }
    };

    const handleManualSubmit = (e) => {
        e.preventDefault();
        const token = extractTokenFromQr(manualInput);
        if (!token) {
            setCameraError('Tautan atau token QR Code tidak valid.');
            return;
        }
        stopCamera();
        onScanSuccess(token);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Scan QR Code" size="sm">
            <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl bg-gray-900 aspect-square max-h-64 w-full flex items-center justify-center">
                    {!cameraError ? (
                        <>
                            <video
                                ref={videoRef}
                                playsInline
                                muted
                                className="h-full w-full object-cover"
                            />
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <div className="h-44 w-44 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                            </div>
                        </>
                    ) : (
                        <div className="px-6 text-center text-white/80 space-y-2">
                            <Camera size={32} className="mx-auto opacity-70" />
                            <p className="text-xs leading-relaxed">{cameraError}</p>
                        </div>
                    )}
                </div>

                <p className="text-center text-xs text-gray-500">{scanHint}</p>

                <div className="flex items-center justify-center">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleUploadQrImage}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        leftIcon={<ImageUp size={16} />}
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full"
                    >
                        Pindai dari Galeri / Gambar
                    </Button>
                </div>

                <form onSubmit={handleManualSubmit} className="space-y-2 border-t border-gray-100 pt-3">
                    <label className="block text-xs font-medium text-gray-600">
                        Atau tempel tautan QR Aktivitas
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={manualInput}
                            onChange={(e) => setManualInput(e.target.value)}
                            placeholder="https://.../aktivitas-public/..."
                            className="flex-1 rounded-lg border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <Button type="submit" intent="submit" leftIcon={<QrCode size={16} />}>
                            Buka
                        </Button>
                    </div>
                </form>
            </div>
        </Modal>
    );
};

/**
 * Modal Pilih Bulan & Tahun untuk menampilkan seluruh aktivitas pegawai pada bulan terpilih.
 */
export const PilihBulanModal = ({ isOpen, onClose, initialTanggal, onApply }) => {
    const now = new Date();
    const defaultYear = now.getFullYear();
    const defaultMonth = now.getMonth() + 1;

    const [bulan, setBulan] = useState(defaultMonth);
    const [tahun, setTahun] = useState(defaultYear);

    useEffect(() => {
        if (!isOpen) return;
        const parsed = String(initialTanggal || '').match(/^(\d{4})-(\d{2})/);
        if (parsed) {
            setTahun(Number(parsed[1]));
            setBulan(Number(parsed[2]));
        } else {
            setTahun(defaultYear);
            setBulan(defaultMonth);
        }
    }, [isOpen, initialTanggal, defaultYear, defaultMonth]);

    const yearOptions = [];
    for (let y = defaultYear - 3; y <= defaultYear + 2; y += 1) {
        yearOptions.push(y);
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        onApply(tahun, bulan);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Pilih Bulan" size="sm">
            <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs text-gray-500">
                    Pilih bulan dan tahun untuk melihat daftar seluruh aktivitas pegawai pada periode tersebut.
                </p>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label htmlFor="pilih-bulan-select" className="mb-1.5 block text-xs font-semibold text-gray-700">
                            Bulan
                        </label>
                        <select
                            id="pilih-bulan-select"
                            value={bulan}
                            onChange={(e) => setBulan(Number(e.target.value))}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            {BULAN_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="pilih-tahun-select" className="mb-1.5 block text-xs font-semibold text-gray-700">
                            Tahun
                        </label>
                        <select
                            id="pilih-tahun-select"
                            value={tahun}
                            onChange={(e) => setTahun(Number(e.target.value))}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            {yearOptions.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" leftIcon={<X size={16} />} onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="submit" intent="submit" leftIcon={<CalendarCheck size={16} />}>
                        Tampilkan
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

/**
 * Modal Tentang Aktivitas Pegawai (informasi fitur dan versi default 0.1.0).
 */
export const TentangAktivitasModal = ({ isOpen, onClose, pegawai }) => (
    <Modal isOpen={isOpen} onClose={onClose} title="Tentang Aktivitas" size="sm">
        <div className="space-y-4">
            <div className="flex items-center gap-3.5 rounded-2xl bg-gray-50 p-3.5 border border-gray-100">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm border border-gray-100">
                    <img src={logo} alt="Logo GAWI" className="h-full w-full object-contain" />
                </span>
                <div className="min-w-0">
                    <h4 className="font-bold text-gray-900">Aktivitas Pegawai GAWI</h4>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        <Info size={12} /> Versi {AKTIVITAS_VERSION}
                    </span>
                </div>
            </div>

            <p className="text-sm leading-relaxed text-gray-600">
                Halaman publik <strong>Aktivitas Pegawai</strong> menampilkan ringkasan agenda kerja pegawai BPS secara real-time melalui pemindaian QR Code tanpa memerlukan login.
            </p>

            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 space-y-1.5 text-xs text-gray-600">
                <p className="font-semibold text-gray-800">Sumber Data Terintegrasi:</p>
                <ul className="space-y-1">
                    <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="text-primary shrink-0" />
                        <span>Perjalanan Dinas & Surat Tugas</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="text-primary shrink-0" />
                        <span>Penugasan Internal & Tim Kerja</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="text-primary shrink-0" />
                        <span>Jadwal Rapat & Kegiatan Satuan Kerja</span>
                    </li>
                </ul>
            </div>

            {pegawai?.satuan_kerja && (
                <p className="text-[11px] text-gray-400">
                    Unit Kerja: {pegawai.satuan_kerja}
                </p>
            )}

            <div className="flex justify-end pt-1">
                <Button type="button" intent="submit" leftIcon={<X size={16} />} onClick={onClose}>
                    Tutup
                </Button>
            </div>
        </div>
    </Modal>
);
