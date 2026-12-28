import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Badge, KondisiBadge } from '../../shared/BmnStatusBadge';

const WARNA_KEBERADAAN = { di_ruangan: 'hijau', berpindah: 'kuning', dipinjam: 'biru', rekanan: 'ungu', dihapuskan: 'abu' };

/** Kondisi sekarang dibanding saat snapshot dikunci. */
export const KondisiTerkini = ({ barang: b }) => {
  if (!b.terkini) return <span className="text-sm">Data tidak ditemukan</span>;
  if (!b.terkini.kondisi_berubah) {
    return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300"><Check size={14} /> Tidak berubah</span>;
  }
  return (
    <div className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
      <p className="whitespace-nowrap">Saat snapshot: {b.kondisi}</p>
      <p className="flex items-center gap-1.5 whitespace-nowrap"><ArrowRight size={14} className="shrink-0" /> Terkini: <KondisiBadge kondisi={b.terkini.kondisi} /></p>
    </div>
  );
};

export const KeberadaanTerkini = ({ barang: b }) =>
  b.terkini ? <Badge warna={WARNA_KEBERADAAN[b.terkini.keberadaan.jenis]}>{b.terkini.keberadaan.teks}</Badge> : '-';
