import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, DoorOpen, Lock } from 'lucide-react';
import Card from '../../components/ui/Card';
import { formatTanggalIndo } from '../../lib/dateUtils';
import { pesanGalat } from '../../services/bmn/bmnApi';
import { alamatPdfPublik, getDbrPublik, getSnapshotPublik } from '../../services/bmn/dbrService';
import DbrRekap from './dbr/components/DbrRekap';
import { KeberadaanTerkini, KondisiTerkini } from './dbr/components/InfoTerkini';
import SnapshotPanel from './dbr/components/SnapshotPanel';
import { labelPeriode } from './dbr/periode';
import BerkasLink from './shared/BerkasLink';
import { KondisiBadge } from './shared/BmnStatusBadge';
import { useBmnQuery } from './shared/hooks/useBmn';

/** PDF publik dibuka lewat alamat langsung, karena pengunjung tidak punya sesi login. */
const denganAlamat = (token, s) => (s?.pdf ? { ...s, pdf: { ...s.pdf, url: alamatPdfPublik(token, s.id) } } : s);

const pesanGagal = (error) =>
  error.response?.status === 404
    ? `${pesanGalat(error)} QR pada pintu mungkin sudah diganti. Hubungi Admin BMN.`
    : pesanGalat(error, 'Data gagal dimuat. Periksa koneksi lalu coba lagi.');

const DaftarBarang = ({ barangs, denganTerkini }) => (
  <ol className="divide-y divide-gray-100 dark:divide-gray-700">
    {barangs.map((b, i) => (
      <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
        <div className="min-w-0 text-sm">
          <p className="font-medium text-gray-900 dark:text-white">{i + 1}. {b.nama_barang}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{b.jenis_bmn}, {b.kode_barang}, NUP {b.nup}</p>
        </div>
        <KondisiBadge kondisi={b.kondisi} />
        {denganTerkini && (
          <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 dark:bg-gray-900/50 px-3 py-2">
            <KondisiTerkini barang={b} />
            <KeberadaanTerkini barang={b} />
          </div>
        )}
      </li>
    ))}
    {barangs.length === 0 && <li className="py-8 text-center text-sm text-gray-500">Belum ada barang di ruangan ini.</li>}
  </ol>
);

/** Halaman tujuan QR pintu. Terbuka tanpa login, tanpa sidebar, dan tanpa nama pemegang. */
const BmnDbrPublik = () => {
  const { token, snapshotId } = useParams();
  const { data: dbr, error } = useBmnQuery(
    ['dbr-publik', token, snapshotId ?? 'sekarang'],
    () => (snapshotId ? getSnapshotPublik(token, snapshotId) : getDbrPublik(token)),
    { placeholderData: undefined, retry: false }
  );
  const pdf = denganAlamat(token, snapshotId ? dbr : dbr?.pdf_terbaru)?.pdf;

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900 px-4 py-6">
      <div className="mx-auto max-w-2xl space-y-5">
        {!dbr && <Card className="py-14 text-center text-sm text-gray-600 dark:text-gray-300">{error ? pesanGagal(error) : 'Memuat data...'}</Card>}
        {dbr && (
          <>
            {snapshotId && (
              <Link to={`/bmn/dbr/${token}`} className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"><ArrowLeft size={16} /> Barang saat ini</Link>
            )}
            <header className="flex items-start gap-3">
              <DoorOpen size={32} className="mt-1 shrink-0 text-primary" />
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Daftar Barang Ruangan</p>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{dbr.ruangan.nama}</h1>
                <p className="text-sm text-gray-600 dark:text-gray-300">{dbr.ruangan.lantai && `Lantai ${dbr.ruangan.lantai}. `}Penanggung jawab: {dbr.ruangan.penanggung_jawab_nama ?? 'belum diisi'}</p>
              </div>
            </header>
            {snapshotId && (
              <p className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200"><Lock size={16} className="shrink-0" /> Snapshot {labelPeriode(dbr.periode)}, dikunci {formatTanggalIndo(dbr.dibuat_pada)}.{dbr.info_terkini && ' Keterangan di bawah setiap barang adalah keadaan terkini.'}</p>
            )}
            {pdf && (
              <div className="rounded-2xl border border-primary/40 bg-primary/5 px-4 py-3">
                <BerkasLink berkas={pdf} label="Buka PDF Bertanda Tangan" />
                {!snapshotId && <p className="text-xs text-gray-600 dark:text-gray-300">Periode {labelPeriode(dbr.pdf_terbaru.periode)}</p>}
              </div>
            )}
            <DbrRekap rekap={dbr.rekap} total={dbr.barangs.length} />
            <Card><DaftarBarang barangs={dbr.barangs} denganTerkini={Boolean(dbr.info_terkini)} /></Card>
            {!snapshotId && (
              <Card>
                <h2 className="mb-3 text-base font-semibold text-gray-900 dark:text-white">Snapshot per periode</h2>
                <SnapshotPanel snapshots={dbr.snapshots.map((s) => denganAlamat(token, s))} keAlamat={(s) => `/bmn/dbr/${token}/snapshot/${s.id}`} />
              </Card>
            )}
          </>
        )}
      </div>
    </main>
  );
};

export default BmnDbrPublik;
