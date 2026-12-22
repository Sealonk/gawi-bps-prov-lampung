import React, { useState } from 'react';
import { ArrowLeftRight, Cpu, History, Info as InfoIcon } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import SummaryPillTabs from '../../../components/ui/SummaryPillTabs';
import { getBarang } from '../../../services/bmn/barangService';
import { LABEL_POSISI } from '../../../constants/bmnDemo';
import { formatCurrencyID, formatTanggalIndo } from '../../../lib/dateUtils';
import { KondisiBadge, SlaBadge, TerkunciBadge } from './BmnStatusBadge';
import { Info } from './FormField';
import RiwayatTimeline from './RiwayatTimeline';
import SoftwarePanel from './SoftwarePanel';
import { useBmnQuery } from './hooks/useBmn';

const Ringkasan = ({ barang: b }) => (
  <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
    <Info label="Kode barang">{b.kode_barang}</Info>
    <Info label="NUP">{b.nup}</Info>
    <Info label="Kategori">{b.kategori === 'tik' ? 'TIK' : 'Non-TIK'}</Info>
    <Info label="Merk / tipe">{b.merk} {b.tipe}</Info>
    <Info label="Pemegang">{b.nama_pengguna ?? 'Belum Ditetapkan'}</Info>
    <Info label="Lokasi">{b.lokasi_ruangan}</Info>
    <Info label="Status pemakaian">{b.status_penggunaan}</Info>
    <Info label="Tanggal perolehan">{formatTanggalIndo(b.tanggal_perolehan)}</Info>
    <Info label="Nilai perolehan">{formatCurrencyID(b.nilai_perolehan, true)}</Info>
    <Info label="Kode QR">{b.qr_token}</Info>
    {b.nomor_sk_penghapusan && <Info label="SK penghapusan">{b.nomor_sk_penghapusan}</Info>}
  </dl>
);

const TiketAktif = ({ tiket }) => (
  <div className={`rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${
    tiket.sla.lewat ? 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-100' : 'bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-100'
  }`}>
    <span><strong>{LABEL_POSISI[tiket.posisi]}</strong>, pengajuan {tiket.nomor_pengajuan}</span>
    {tiket.sla.hari !== null && <SlaBadge sla={tiket.sla} />}
  </div>
);

/** Detail barang: ringkasan, histori lengkap, dan software. Hanya untuk dibaca. */
const BarangDetailModal = ({ barangId, tabAwal = 'ringkasan', onClose, onPindah }) => {
  const [tab, setTab] = useState(tabAwal);
  const { data: barang, error } = useBmnQuery(['barang', barangId], () => getBarang(barangId), { placeholderData: undefined });

  const tabs = [
    { key: 'ringkasan', label: 'Ringkasan', icon: <InfoIcon size={14} />, variant: 'blue' },
    { key: 'histori', label: 'Histori', icon: <History size={14} />, variant: 'amber', count: barang?.riwayats.length },
    ...(barang?.kategori === 'tik' ? [{ key: 'software', label: 'Software', icon: <Cpu size={14} />, variant: 'violet', count: barang.software.length }] : []),
  ];

  return (
    <Modal isOpen onClose={onClose} title={barang?.nama_barang ?? 'Detail Barang'}>
      {!barang && <p className="py-10 text-center text-sm text-gray-500">{error ? 'Barang tidak ditemukan.' : 'Memuat data...'}</p>}
      {barang && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap gap-2">
              <KondisiBadge kondisi={barang.kondisi} />
              {barang.terkunci && <TerkunciBadge />}
            </div>
            {onPindah && !barang.larangan.perpindahan && (
              <Button intent="cancel" leftIcon={<ArrowLeftRight size={16} />} onClick={() => onPindah(barang)}>Barang Berpindah</Button>
            )}
          </div>
          {barang.tiket_aktif && <TiketAktif tiket={barang.tiket_aktif} />}
          <SummaryPillTabs items={tabs} activeKey={tab} onChange={setTab} />
          {tab === 'ringkasan' && <Ringkasan barang={barang} />}
          {tab === 'histori' && <RiwayatTimeline riwayats={barang.riwayats} />}
          {tab === 'software' && <SoftwarePanel software={barang.software} />}
        </>
      )}
    </Modal>
  );
};

export default BarangDetailModal;
