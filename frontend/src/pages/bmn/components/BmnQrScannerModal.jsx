import React, { useState, useRef, useEffect } from 'react';
import { ScanLine, Camera, CameraOff, Search, ClipboardCheck, QrCode, FileCheck2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { scanBmnQr } from '../../../services/bmnService';
import { showAlert } from '../../../lib/sweetalert';

const BmnQrScannerModal = ({ isOpen, onClose, onOpenTracking, onOpenQr, onDownloadPdf }) => {
  const [tokenInput, setTokenInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scannedAsset, setScannedAsset] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setScannedAsset(null);
      setTokenInput('');
    }
  }, [isOpen]);

  const lookupQr = async (rawValue) => {
    const cleanToken = String(rawValue || '').trim();
    if (!cleanToken) return;
    setScanning(true);
    try {
      const res = await scanBmnQr(cleanToken);
      setScannedAsset(res?.data || null);
      stopCamera();
    } catch (err) {
      showAlert.error('QR / Token Tidak Ditemukan', err?.response?.data?.message || 'Pastikan kode QR atau NUP terdaftar.');
      setScannedAsset(null);
    } finally {
      setScanning(false);
    }
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showAlert.warning('Kamera tidak tersedia pada browser ini. Gunakan input manual atau barcode scanner.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              setTokenInput(codes[0].rawValue);
              await lookupQr(codes[0].rawValue);
              return;
            }
          } catch {
            // ignore frame read error
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    } catch {
      showAlert.error('Izin kamera ditolak');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Scan QR Code & Verifikasi Fisik BMN" size="md">
      <div className="space-y-4">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Arahkan kamera ke stiker QR pada perangkat BMN, gunakan alat <em>barcode scanner</em>, atau ketik Token QR / NUP secara manual.
        </p>

        {/* Area Kamera */}
        {cameraActive && (
          <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-black aspect-video">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            <div className="absolute inset-0 border-2 border-primary/70 m-8 rounded-xl pointer-events-none" />
          </div>
        )}

        <form
          onSubmit={(e) => { e.preventDefault(); lookupQr(tokenInput); }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[200px]">
            <ScanLine className="size-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tempel Token QR atau masukkan NUP..."
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              autoFocus
            />
          </div>

          <Button type="submit" variant="primary" loading={scanning} className="px-4 rounded-xl flex items-center gap-1.5">
            <Search size={14} /><span>Cari</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={cameraActive ? stopCamera : startCamera}
            className="px-3.5 rounded-xl flex items-center gap-1.5"
          >
            {cameraActive ? <CameraOff size={15} /> : <Camera size={15} />}
            <span className="text-xs">{cameraActive ? 'Matikan' : 'Kamera'}</span>
          </Button>
        </form>

        {/* Hasil Scan */}
        {scannedAsset && (
          <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Aset Terverifikasi • {scannedAsset.jenis_bmn}
                </span>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{scannedAsset.nama_barang}</h4>
                <p className="text-xs font-mono text-gray-600 dark:text-gray-300">
                  Kode: {scannedAsset.kode_barang} | NUP: {scannedAsset.nup}
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                {scannedAsset.kondisi}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-400 block">Pemegang Sah:</span>
                <span className="font-semibold">{scannedAsset.nama_pemegang || scannedAsset.nama_pengguna || 'Tersedia di Gudang'}</span>
              </div>
              <div>
                <span className="text-gray-400 block">Lokasi / Satker:</span>
                <span className="font-semibold">{scannedAsset.lokasi_ruangan || scannedAsset.nama_satker || '-'}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/60">
              <Button variant="primary" size="sm" onClick={() => onOpenTracking(scannedAsset)} className="flex items-center gap-1.5 text-xs">
                <ClipboardCheck size={14} /><span>Update Kondisi / Mutasi</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onOpenQr(scannedAsset)} className="flex items-center gap-1.5 text-xs">
                <QrCode size={14} /><span>Cetak Label</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => onDownloadPdf(scannedAsset, 'bast')} className="flex items-center gap-1.5 text-xs">
                <FileCheck2 size={14} /><span>PDF BAST</span>
              </Button>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
};

export default BmnQrScannerModal;