import React from 'react';
import BmnTable from '../../shared/BmnTable';
import { KondisiBadge } from '../../shared/BmnStatusBadge';
import { KeberadaanTerkini, KondisiTerkini } from './InfoTerkini';

const KOLOM_LENGKAP = [
  { key: 'nama', label: 'Nama barang', render: (b) => <span className="block min-w-40 font-medium">{b.nama_barang}</span> },
  { key: 'tipe', label: 'Tipe / Jenis', render: (b) => b.jenis_bmn },
  { key: 'kode', label: 'Kode barang', render: (b) => b.kode_barang },
  { key: 'nup', label: 'NUP', render: (b) => b.nup },
];

/** Identitas barang dalam satu kolom, supaya dua kolom terkini muat tanpa digeser. */
const KOLOM_RINGKAS = [
  {
    key: 'nama',
    label: 'Barang',
    render: (b) => (
      <div className="min-w-40">
        <p className="font-medium">{b.nama_barang}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{b.jenis_bmn}, {b.kode_barang}, <span className="whitespace-nowrap">NUP {b.nup}</span></p>
      </div>
    ),
  },
];

/** Daftar barang ruangan. Dua kolom terkini hanya ada pada snapshot. */
const DbrTabel = ({ barangs, denganPemegang, denganTerkini = false }) => {
  const nomor = new Map(barangs.map((b, i) => [b.id, i + 1]));
  const columns = [
    { key: 'no', label: 'No', render: (b) => nomor.get(b.id) },
    ...(denganTerkini ? KOLOM_RINGKAS : KOLOM_LENGKAP),
    { key: 'kondisi', label: denganTerkini ? 'Saat snapshot' : 'Kondisi', render: (b) => <KondisiBadge kondisi={b.kondisi} /> },
    ...(denganTerkini
      ? [
          { key: 'kondisi_terkini', label: 'Kondisi terkini', render: (b) => <KondisiTerkini barang={b} /> },
          { key: 'keberadaan', label: 'Keberadaan terkini', render: (b) => <KeberadaanTerkini barang={b} /> },
        ]
      : []),
    ...(denganPemegang ? [{ key: 'pemegang', label: denganTerkini ? 'Pemegang' : 'Pemegang', render: (b) => b.nama_pengguna ?? 'Belum Ditetapkan' }] : []),
  ];
  return <BmnTable columns={columns} hasil={{ data: barangs }} kosong="Belum ada barang di ruangan ini." />;
};

export default DbrTabel;
