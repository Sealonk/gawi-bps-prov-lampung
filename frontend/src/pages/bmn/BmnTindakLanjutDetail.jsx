import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, FileText } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { SLA_HARI_KERJA } from '../../constants/bmn';
import { pesanGalat } from '../../services/bmn/bmnApi';
import { getPengajuan } from '../../services/bmn/pengajuanService';
import BmnPage from './shared/BmnPage';
import BastPreviewModal, { punyaBast } from './shared/BastPreviewModal';
import { PengajuanInfo } from './shared/PengajuanRingkas';
import PosisiTimeline from './shared/PosisiTimeline';
import { useBmnQuery } from './shared/hooks/useBmn';
import AksiPanel from './tindak-lanjut/components/AksiPanel';

const Judul = ({ children }) => <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-white">{children}</h2>;

const BmnTindakLanjutDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bast, setBast] = useState(false);
  const { data: p, error } = useBmnQuery(['pengajuan', String(id)], () => getPengajuan(id), { placeholderData: undefined });

  return (
    <BmnPage
      title="Detail Tindak Lanjut"
      subtitle={p ? `${p.nomor_pengajuan}, ${p.nama_barang}` : 'Proses pengajuan BMN'}
      icon="fact_check"
      izin="tindak_lanjut"
      jejak={[{ label: 'Tindak Lanjut BMN', to: '/bmn/tindak-lanjut' }, { label: 'Detail' }]}
      actions={
        <>
          {p && punyaBast(p) && <Button intent="submit" leftIcon={<FileText size={16} />} onClick={() => setBast(true)}>Pratinjau BAST</Button>}
          <Button intent="back" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate('/bmn/tindak-lanjut')}>Kembali</Button>
        </>
      }
    >
      {!p && <Card className="py-14 text-center text-sm text-gray-500">{error ? pesanGalat(error, 'Pengajuan gagal dimuat. Silakan coba lagi.') : 'Memuat data...'}</Card>}
      {p && (
        <>
          {p.sla.lewat && (
            <p role="alert" className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm font-medium text-red-900 dark:text-red-100">
              <AlertTriangle size={18} className="shrink-0" />
              Sudah {p.sla.hari} hari kerja, melewati batas {SLA_HARI_KERJA} hari kerja. Di posisi sekarang selama {p.sla.hari_di_posisi} hari kerja.
            </p>
          )}
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2"><Judul>Data pengajuan</Judul><PengajuanInfo pengajuan={p} /></Card>
            <div className="space-y-5">
              <Card><Judul>Langkah berikutnya</Judul><AksiPanel pengajuan={p} /></Card>
              <Card><Judul>Perjalanan pengajuan</Judul><PosisiTimeline riwayat={p.riwayat_posisi} /></Card>
            </div>
          </div>
        </>
      )}
      {bast && p && <BastPreviewModal pengajuan={p} onClose={() => setBast(false)} />}
    </BmnPage>
  );
};

export default BmnTindakLanjutDetail;
