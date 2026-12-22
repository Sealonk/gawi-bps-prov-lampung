import { useCallback, useEffect, useRef, useState } from 'react';

const JEDA_BACA_MS = 200;

const alasanTidakDidukung = () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    return 'Kamera hanya bisa dipakai lewat HTTPS atau localhost. Ketik kode atau gunakan simulasi.';
  }
  if (!('BarcodeDetector' in window)) {
    return 'Browser ini belum bisa membaca QR dari kamera. Ketik kode atau gunakan simulasi.';
  }
  return null;
};

/** Membaca QR dari kamera memakai BarcodeDetector bawaan browser. */
const useKameraQr = (onKode) => {
  const videoRef = useRef(null);
  const onKodeRef = useRef(onKode);
  const [stream, setStream] = useState(null);
  const [pesan, setPesan] = useState('');

  useEffect(() => { onKodeRef.current = onKode; }, [onKode]);

  const nyalakan = async () => {
    const alasan = alasanTidakDidukung();
    if (alasan) {
      setPesan(alasan);
      return;
    }
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }));
      setPesan('');
    } catch {
      setPesan('Kamera tidak dapat dibuka. Periksa izin kamera, atau ketik kode secara manual.');
    }
  };

  const matikan = useCallback(() => setStream(null), []);

  useEffect(() => {
    const video = videoRef.current;
    if (!stream || !video) return undefined;

    let timer;
    let berhenti = false;
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    video.srcObject = stream;
    video.play().catch(() => setPesan('Pratinjau kamera tidak dapat diputar.'));

    const baca = async () => {
      if (video.readyState >= 2) {
        // Bingkai yang gagal dibaca dilewati; bingkai berikutnya dicoba lagi
        const hasil = await detector.detect(video).catch(() => []);
        if (berhenti) return;
        if (hasil[0]?.rawValue) {
          setStream(null);
          onKodeRef.current(hasil[0].rawValue);
          return;
        }
      }
      if (!berhenti) timer = setTimeout(baca, JEDA_BACA_MS);
    };
    baca();

    return () => {
      berhenti = true;
      clearTimeout(timer);
      video.srcObject = null;
      stream.getTracks().forEach((track) => track.stop());
    };
  }, [stream]);

  return { videoRef, aktif: Boolean(stream), pesan, nyalakan, matikan };
};

export default useKameraQr;
