import React from 'react';
import BmnTable from '../../shared/BmnTable';
import { KondisiBadge } from '../../shared/BmnStatusBadge';

/** Daftar barang ruangan. Kolom pemegang hanya untuk halaman di dalam aplikasi. */
const DbrTabel = ({ barangs, denganPemegang }) => {
  const nomor = new Map(barangs.map((b, i) => [b.id, i + 1]));
  const columns = [
    { key: 'no', label: 'No', render: (b) => nomor.get(b.id) },
    { key: 'nama', label: 'Nama barang', render: (b) => <span className="block min-w-40 font-medium">{b.nama_barang}</span> },
    { key: 'tipe', label: 'Tipe / Jenis', render: (b) => b.jenis_bmn },
    { key: 'kode', label: 'Kode barang', render: (b) => b.kode_barang },
    { key: 'nup', label: 'NUP', render: (b) => b.nup },
    { key: 'kondisi', label: 'Kondisi', render: (b) => <KondisiBadge kondisi={b.kondisi} /> },
    ...(denganPemegang ? [{ key: 'pemegang', label: 'Pemegang', render: (b) => b.nama_pengguna ?? 'Belum Ditetapkan' }] : []),
  ];
  return <BmnTable columns={columns} hasil={{ data: barangs }} kosong="Belum ada barang di ruangan ini." />;
};

export default DbrTabel;
