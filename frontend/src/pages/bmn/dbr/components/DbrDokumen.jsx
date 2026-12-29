import React from 'react';
import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils';
import { useBmnPeran } from '../../shared/hooks/useBmn';
import { labelPeriode } from '../periode';

const SEL = { border: '1px solid #333', padding: '4px 6px', textAlign: 'left' };

/**
 * Daftar Barang Ruangan siap cetak dengan dua kolom tanda tangan.
 * TODO(konfirmasi tim BMN #9): penanda tangan kedua Admin BMN atau Kepala BMN.
 */
const DbrDokumen = ({ dbr, denganPemegang }) => {
  const { bisa, profil } = useBmnPeran();
  const kolom = [
    ['Nama Barang', (b) => b.nama_barang],
    ['Tipe / Jenis', (b) => b.jenis_bmn],
    ['Kode Barang', (b) => b.kode_barang],
    ['NUP', (b) => b.nup],
    ['Kondisi', (b) => b.kondisi],
    ...(denganPemegang ? [['Pemegang', (b) => b.nama_pengguna ?? '-']] : []),
  ];
  const penandaTangan = [
    ['Penanggung Jawab Ruangan', dbr.ruangan.penanggung_jawab_nama, dbr.ruangan.penanggung_jawab_nip],
    // Dikosongkan untuk ditulis tangan bila yang mencetak bukan Admin BMN
    ['Admin / Kepala BMN', ...(bisa('data_master') ? [profil.nama, profil.nip] : [])],
  ];

  // Gaya inline agar hasil cetak tidak terpengaruh tema gelap aplikasi
  return (
    <article style={{ background: '#fff', color: '#111', fontFamily: 'Arial, sans-serif', fontSize: 12, lineHeight: 1.5 }}>
      <h2 style={{ textAlign: 'center', fontSize: 17, fontWeight: 700, margin: 0 }}>DAFTAR BARANG RUANGAN</h2>
      <p style={{ textAlign: 'center', margin: '2px 0 14px' }}>
        {dbr.ruangan.label}, {dbr.periode ? `periode ${labelPeriode(dbr.periode)}` : `per ${formatTanggalIndo(toIsoDate())}`}
      </p>
      <p style={{ margin: '0 0 8px' }}>Rekap: {dbr.rekap.map((r) => `${r.tipe} ${r.total}`).join(', ') || '-'}. Jumlah {dbr.barangs.length} barang.</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead><tr><th style={SEL}>No</th>{kolom.map(([label]) => <th key={label} style={SEL}>{label}</th>)}</tr></thead>
        <tbody>
          {dbr.barangs.map((b, i) => (
            <tr key={b.id} style={{ breakInside: 'avoid' }}><td style={SEL}>{i + 1}</td>{kolom.map(([label, isi]) => <td key={label} style={SEL}>{isi(b)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, textAlign: 'center', breakInside: 'avoid' }}>
        {penandaTangan.map(([jabatan, nama, nip]) => (
          <div key={jabatan} style={{ width: '42%' }}>
            <p style={{ margin: 0 }}>{jabatan}</p>
            <p style={{ margin: '64px 0 0', textDecoration: 'underline', fontWeight: 700 }}>{nama || '.'.repeat(40)}</p>
            {nip && <p style={{ margin: 0 }}>NIP {nip}</p>}
          </div>
        ))}
      </div>
    </article>
  );
};

export default DbrDokumen;
