import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn } from 'lucide-react';
import Button from '../../../components/ui/Button';
import FotoBarang from './FotoBarang';
import useBerkas from './hooks/useBerkas';

/** Foto ukuran penuh di atas halaman atau modal. */
const FotoLightbox = ({ url, label, onClose }) => {
  useEffect(() => {
    // Ditangkap lebih dulu di window, supaya Esc tidak ikut menutup modal di belakangnya
    const handleEscape = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-black/85 p-4 animate-modal-backdrop"
      // Event React menembus portal, jadi klik di sini tidak boleh sampai ke baris tabel atau modal
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <img src={url} alt={label} className="max-h-[80vh] max-w-full rounded-xl object-contain animate-modal-slide-up" onClick={(e) => e.stopPropagation()} />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <p className="text-sm font-medium text-white">{label}</p>
        <Button autoFocus intent="cancel" leftIcon={<X size={16} />}>Tutup Foto</Button>
      </div>
    </div>,
    document.body
  );
};

/** Foto yang dapat diklik untuk diperbesar. Tanpa foto, yang tampil ikon tipe barang. */
export const FotoPerbesar = ({ berkas, tipe, label, className = 'size-20' }) => {
  const [buka, setBuka] = useState(false);
  const { url } = useBerkas(berkas);
  if (!url) return <FotoBarang berkas={null} tipe={tipe} className={className} />;
  return (
    <>
      <button
        type="button"
        title={`Perbesar ${label}`}
        aria-label={`Perbesar ${label}`}
        onClick={(e) => { e.stopPropagation(); setBuka(true); }}
        className={`group/foto relative shrink-0 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      >
        <img src={url} alt={label} className="size-full object-cover" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity group-hover/foto:opacity-100 group-focus-visible/foto:opacity-100">
          <ZoomIn className="size-5" aria-hidden="true" />
        </span>
      </button>
      {buka && <FotoLightbox url={url} label={label} onClose={() => setBuka(false)} />}
    </>
  );
};

export default FotoLightbox;
