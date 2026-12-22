import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ScanLine,
  Camera,
  CameraOff,
  Search,
  ClipboardCheck,
  QrCode,
  FileCheck2,
  RefreshCw,
  X,
  AlertTriangle,
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { scanBmnQr } from '../../../services/bmnService';
import { showAlert } from '../../../lib/sweetalert';

const KONDISI_BADGE_MAP = {
  Baik: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Rusak Ringan': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  'Rusak Berat': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

const extractToken = (rawValue) => {
  const clean = String(rawValue || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      const paramToken = parsed.searchParams.get('token') || parsed.searchParams.get('qr');
      if (paramToken) return paramToken.trim();
      const parts = parsed.pathname.split('/').filter(Boolean);
      const scanIdx = parts.findIndex((p) => p === 'scan' || p === 'qr');
      if (scanIdx >= 0 && parts[scanIdx + 1]) return decodeURIComponent(parts[scanIdx + 1]);
    } catch {
      // Gunakan string asli jika URL tidak valid
    }
  }
  return clean;
};

const BmnQrScannerModal = ({ isOpen, onClose, onOpenTracking, onOpenQr, onDownloadPdf }) => {
  const [tokenInput, setTokenInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [detectorSupported, setDetectorSupported] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [scannedAsset, setScannedAsset] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafIdRef = useRef(null);
  const isDetectingRef = useRef(false);
  const isMountedRef = useRef(true);

  const stopCamera = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    isDetectingRef.current = false;
    if (isMountedRef.current) {
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setScannedAsset(null);
      setTokenInput('');
      setErrorMsg('');
      setScanning(false);
    }
  }, [isOpen, stopCamera]);

  const lookupQr = useCallback(
    async (rawValue) => {
      const cleanToken = extractToken(rawValue);
      if (!cleanToken) {
        setErrorMsg('Masukkan token QR atau NUP terlebih dahulu.');
        return;
      }

      setScanning(true);
      setErrorMsg('');
      try {
        const res = await scanBmnQr(cleanToken);
        const asset = res?.data?.id
          ? res.data
          : res?.data?.data?.id
          ? res.data.data
          : res?.data || null;

        if (!isMountedRef.current) return;
        setScannedAsset(asset);
        if (asset) {
          stopCamera();
        } else {
          setErrorMsg('Data aset tidak ditemukan untuk kode QR tersebut.');
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        const msg =
          err?.response?.data?.message || 'Pastikan kode QR atau NUP terdaftar pada inventaris BMN.';
        setErrorMsg(msg);
        showAlert.error('QR / Token Tidak Ditemukan', msg);
        setScannedAsset(null);
      } finally {
        isDetectingRef.current = false;
        if (isMountedRef.current) {
          setScanning(false);
        }
      }
    },
    [stopCamera]
  );

  // Pasang stream kamera & mulai deteksi QR hanya setelah elemen <video> benar-benar ter-render
  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;

    let cancelled = false;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;

    const beginDetection = () => {
      const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window;
      setDetectorSupported(supported);
      if (!supported) return;

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });

      const tick = async () => {
        if (cancelled || !streamRef.current || !videoRef.current) return;
        if (!isDetectingRef.current && videoRef.current.readyState >= 2) {
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue && !cancelled) {
              isDetectingRef.current = true;
              const raw = codes[0].rawValue;
              setTokenInput(raw);
              await lookupQr(raw);
              return;
            }
          } catch {
            // Abaikan error pembacaan per-frame
          }
        }
        if (!cancelled) {
          rafIdRef.current = requestAnimationFrame(tick);
        }
      };

      rafIdRef.current = requestAnimationFrame(tick);
    };

    videoEl
      .play()
      .then(() => {
        if (!cancelled) beginDetection();
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('Gagal memutar pratinjau kamera di browser ini.');
          stopCamera();
        }
      });

    return () => {
      cancelled = true;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [cameraActive, lookupQr, stopCamera]);

  const startCamera = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia) {
      const msg =
        'Kamera tidak tersedia pada browser ini (membutuhkan HTTPS/localhost). Gunakan input manual atau barcode scanner.';
      setErrorMsg(msg);
      showAlert.warning(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      setCameraActive(true);
    } catch (err) {
      const name = err?.name || '';
      const msg =
        name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Aktifkan izin kamera pada browser lalu coba lagi.'
          : name === 'NotFoundError'
          ? 'Perangkat kamera tidak ditemukan pada perangkat ini.'
          : name === 'NotReadableError'
          ? 'Kamera sedang digunakan oleh aplikasi lain.'
          : 'Gagal mengakses kamera perangkat.';
      setErrorMsg(msg);
      showAlert.error(msg);
    }
  };

  const isDisposed =
    Boolean(scannedAsset?.tanggal_penghapusan) ||
    /dihapuskan|dimusnahkan/i.test(String(scannedAsset?.status_penggunaan || ''));
  const kondisiBadgeClass =
    KONDISI_BADGE_MAP[scannedAsset?.kondisi] ||
    'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Scan QR Code & Verifikasi Fisik BMN" size="md">
      <div className="space-y-4">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Arahkan kamera ke stiker QR pada perangkat BMN, gunakan alat <em>barcode scanner</em>, atau ketik Token QR / NUP secara manual.
        </p>

        {/* Area Kamera */}
        {cameraActive && (
          <div className="space-y-2">
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-black aspect-video">
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline autoPlay />
              <div className="absolute inset-0 border-2 border-primary/70 m-8 rounded-xl pointer-events-none" />
            </div>
            {!detectorSupported && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Browser ini belum mendukung deteksi QR otomatis via kamera. Gunakan Chrome/Edge terbaru di ponsel, barcode scanner, atau input Token QR manual di bawah.
                </span>
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupQr(tokenInput);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[200px]">
            <ScanLine className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tempel Token QR atau masukkan NUP..."
              value={tokenInput}
              onChange={(e) => {
                setTokenInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              autoFocus
            />
            {tokenInput && (
              <button
                type="button"
                onClick={() => {
                  setTokenInput('');
                  setScannedAsset(null);
                  setErrorMsg('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                title="Bersihkan input"
                aria-label="Bersihkan input"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={scanning}
            className="px-4 rounded-xl flex items-center gap-1.5"
          >
            {scanning ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
            <span>Cari</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={cameraActive ? stopCamera : startCamera}
            disabled={scanning}
            className="px-3.5 rounded-xl flex items-center gap-1.5"
          >
            {cameraActive ? <CameraOff size={15} /> : <Camera size={15} />}
            <span className="text-xs">{cameraActive ? 'Matikan' : 'Kamera'}</span>
          </Button>
        </form>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Hasil Scan */}
        {scannedAsset && (
          <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Aset Terverifikasi • {scannedAsset.jenis_bmn || '-'}
                </span>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5 break-words">
                  {scannedAsset.nama_barang}
                </h4>
                <p className="text-xs font-mono text-gray-600 dark:text-gray-300">
                  Kode: {scannedAsset.kode_barang} | NUP: {scannedAsset.nup}
                </p>
                {isDisposed && (
                  <span className="inline-flex mt-1 text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/50 px-2 py-0.5 rounded-full">
                    Aset Sudah Dihapuskan / Dimusnahkan
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${kondisiBadgeClass}`}>
                {scannedAsset.kondisi || '-'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-400 block">Pemegang Sah:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {scannedAsset.nama_pemegang ||
                    scannedAsset.pegawai?.nama_lengkap ||
                    scannedAsset.nama_pengguna ||
                    'Tersedia di Gudang'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block">Lokasi / Satker:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {scannedAsset.lokasi_ruangan ||
                    scannedAsset.nama_satker ||
                    scannedAsset.satuan_kerja?.nama ||
                    '-'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/60">
              {onOpenTracking && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenTracking(scannedAsset)}
                  className="flex items-center gap-1.5 text-xs"
                >
                  <ClipboardCheck size={14} />
                  <span>Update Kondisi / Mutasi</span>
                </Button>
              )}
              {onOpenQr && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenQr(scannedAsset)}
                  className="flex items-center gap-1.5 text-xs"
                >
                  <QrCode size={14} />
                  <span>Cetak Label</span>
                </Button>
              )}
              {onDownloadPdf && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onDownloadPdf(scannedAsset, 'bast')}
                  className="flex items-center gap-1.5 text-xs"
                >
                  <FileCheck2 size={14} />
                  <span>PDF BAST</span>
                </Button>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default BmnQrScannerModal;