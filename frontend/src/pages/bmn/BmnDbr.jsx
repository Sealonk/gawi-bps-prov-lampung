import React, { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, Printer, QrCode } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { formatTanggalIndo } from '../../lib/dateUtils';
import { pesanGalat } from '../../services/bmn/bmnApi';
import { getDbr, getSnapshot, simpanPdfSnapshot } from '../../services/bmn/dbrService';
import BuatSnapshotModal from './dbr/components/BuatSnapshotModal';
import CetakDbrModal from './dbr/components/CetakDbrModal';
import DbrRekap from './dbr/components/DbrRekap';
import DbrTabel from './dbr/components/DbrTabel';
import QrRuanganModal from './dbr/components/QrRuanganModal';
import SnapshotPanel from './dbr/components/SnapshotPanel';
import { labelPeriode } from './dbr/periode';
import BerkasLink from './shared/BerkasLink';
import BerkasUpload from './shared/BerkasUpload';
import BmnPage from './shared/BmnPage';
import { useBmnAksi, useBmnPeran, useBmnQuery } from './shared/hooks/useBmn';

const Judul = ({ children }) => <h2 className="mb-3 text-base font-semibold text-gray-900 dark:text-white">{children}</h2>;

/** Unggah PDF hanya untuk Admin BMN; peran lain cukup membuka PDF-nya. */
const PdfBertandaTangan = ({ snapshot, bolehUbah }) => {
  const { jalankan } = useBmnAksi((pdf) => simpanPdfSnapshot(snapshot.id, pdf));
  if (!bolehUbah) return snapshot.pdf ? <BerkasLink berkas={snapshot.pdf} /> : <p className="text-sm text-gray-500 dark:text-gray-400">Belum diunggah.</p>;
  return (
    <>
      <BerkasUpload label="DBR bertanda tangan" jenis="pdf" value={snapshot.pdf} onChange={jalankan} />
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">PDF ini dapat dibuka siapa pun yang scan QR di pintu. QR tidak perlu diganti.</p>
    </>
  );
};

/** DBR satu ruangan di dalam aplikasi: daftar real-time, atau snapshot lewat `?snapshot=ID`. */
const BmnDbr = () => {
  const { ruanganId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { bisa } = useBmnPeran();
  const [modal, setModal] = useState(null);
  const snapshotId = searchParams.get('snapshot');
  const admin = bisa('data_master');

  const { data: dbr, error } = useBmnQuery(['dbr', ruanganId], () => getDbr(ruanganId), { placeholderData: undefined, retry: false });
  const { data: snapshot, error: errorSnapshot } = useBmnQuery(['dbr-snapshot', snapshotId], () => getSnapshot(snapshotId), {
    enabled: Boolean(snapshotId), placeholderData: undefined, retry: false,
  });
  const tampil = snapshotId ? snapshot : dbr;
  const gagal = error ?? errorSnapshot;
  const alamat = `/bmn/monitoring/dbr/${ruanganId}`;

  return (
    <BmnPage
      title={dbr ? `DBR ${dbr.ruangan.nama}` : 'Daftar Barang Ruangan'}
      subtitle={dbr ? `${dbr.ruangan.label}. Penanggung jawab: ${dbr.ruangan.penanggung_jawab_nama ?? 'belum diisi'}` : 'Daftar Barang Ruangan'}
      icon="meeting_room"
      bertumpuk
      jejak={[{ label: 'Monitoring BMN', to: '/bmn/monitoring?kelompok=ruangan' }, { label: 'DBR' }]}
      actions={
        <>
          <Button intent="back" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate(snapshotId ? alamat : '/bmn/monitoring?kelompok=ruangan')}>Kembali</Button>
          {dbr?.ruangan.token_publik && dbr.ruangan.aktif && <Button intent="cancel" leftIcon={<QrCode size={16} />} onClick={() => setModal('qr')}>QR Ruangan</Button>}
          {tampil && <Button intent="edit" leftIcon={<Printer size={16} />} onClick={() => setModal('cetak')}>Cetak DBR</Button>}
          {admin && dbr && !snapshotId && <Button intent="submit" leftIcon={<Lock size={16} />} onClick={() => setModal('snapshot')}>Buat Snapshot</Button>}
        </>
      }
    >
      {!tampil && <Card className="py-14 text-center text-sm text-gray-500">{gagal ? pesanGalat(gagal, 'DBR gagal dimuat. Silakan coba lagi.') : 'Memuat data...'}</Card>}
      {tampil && dbr && (
        <div className="grid items-start gap-5 xl:grid-cols-4">
          <Card className="min-w-0 xl:col-span-3">
            <Judul>{snapshotId ? `Snapshot ${labelPeriode(tampil.periode)}` : 'Barang saat ini'}</Judul>
            {snapshotId && (
              <p className="mb-4 flex items-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
                <Lock size={16} className="shrink-0" /> Dikunci {formatTanggalIndo(tampil.dibuat_pada)} oleh {tampil.dibuat_oleh}. Daftarnya tetap; kolom terkini dihitung saat halaman ini dibuka.
              </p>
            )}
            <div className="mb-4"><DbrRekap rekap={tampil.rekap} total={tampil.barangs.length} /></div>
            <DbrTabel barangs={tampil.barangs} denganPemegang denganTerkini={Boolean(snapshotId)} />
          </Card>
          <div className="space-y-5">
            {snapshotId && <Card><Judul>PDF bertanda tangan</Judul><PdfBertandaTangan snapshot={tampil} bolehUbah={admin} /></Card>}
            <Card><Judul>Snapshot per periode</Judul><SnapshotPanel snapshots={dbr.snapshots} keAlamat={(s) => `${alamat}?snapshot=${s.id}`} /></Card>
          </div>
        </div>
      )}
      {modal === 'qr' && <QrRuanganModal ruangans={[dbr.ruangan]} onClose={() => setModal(null)} />}
      {modal === 'cetak' && tampil && <CetakDbrModal dbr={tampil} onClose={() => setModal(null)} />}
      {modal === 'snapshot' && <BuatSnapshotModal ruangan={dbr.ruangan} total={dbr.barangs.length} onClose={() => setModal(null)} />}
    </BmnPage>
  );
};

export default BmnDbr;
