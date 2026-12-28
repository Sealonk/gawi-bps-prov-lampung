import React from 'react';
import { Armchair, Camera, Car, Laptop, Monitor, Package, Printer, Projector, Wind } from 'lucide-react';
import useBerkas from './hooks/useBerkas';

const IKON = {
  Laptop, Kamera: Camera, Printer, Proyektor: Projector, AC: Wind, Kursi: Armchair,
  'PC Unit': Monitor, Monitor, 'Mobil Dinas': Car,
};

/** Foto barang; ikon tipe barang ditampilkan bila foto belum ada. */
const FotoBarang = ({ berkas, tipe, alt = '', className = 'size-12' }) => {
  const { url } = useBerkas(berkas);
  if (url) return <img src={url} alt={alt} className={`shrink-0 rounded-xl object-cover border border-gray-200 dark:border-gray-700 ${className}`} />;
  const Ikon = IKON[tipe] ?? Package;
  return (
    <span className={`shrink-0 rounded-xl bg-gray-100 dark:bg-gray-700/60 text-gray-400 flex items-center justify-center ${className}`}>
      <Ikon className="size-1/2" aria-hidden="true" />
    </span>
  );
};

export default FotoBarang;
