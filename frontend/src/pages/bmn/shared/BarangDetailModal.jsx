import React, { useState } from 'react';
import { ArrowLeftRight, Cpu, History, Info as InfoIcon } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import SummaryPillTabs from '../../../components/ui/SummaryPillTabs';
import { getBarang } from '../../../services/bmn/barangService';
import { LABEL_POSISI } from '../../../constants/bmnDemo';
import { formatCurrencyID, formatTanggalIndo } from '../../../lib/dateUtils';
import { KondisiBadge, SlaBadge, TerkunciBadge } from './BmnStatusBadge';
import BerkasLink from './BerkasLink';
import FotoBarang from './FotoBarang';
import { Info } from './FormField';
import RiwayatTimeline from './RiwayatTimeline';
import SoftwarePanel from './SoftwarePanel';
import { useBmnQuery } from './hooks/useBmn';

const Ringkasan = ({ barang: b }) => (
  <div className="flex flex-col gap-5 sm:flex-row">
    <FotoBarang berkas={b.foto} tipe={b.jenis_bmn} alt={`Foto ${b.nama_barang}`} className="size-40" />
    <dl className="grid flex-1 grid-cols-2 md:grid-cols-3 gap-4">
      <Info label="Kode barang">{b.kode_barang}</Info>
      <Info label="NUP">{b.nup}</Info>
      <Info label="Tipe / jenis">{b.jenis_bmn} ({b.kategori === 'tik' ? 'TIK' : 'Non-TIK'})</Info>
      <Info label="Merk">{b.merk}</Info>
      <Info label="Model / seri">{b.tipe}</Info>
      <Info label="Nama lain">{b.nama_lain}</Info>
      <Info label="Spesifikasi">{b.spesifikasi}</Info>
      <Info label="Pemegang">{b.nama_pengguna ?? 'Belum Ditetapkan'}</Info>
      <Info label="Lokasi">{b.lokasi_ruangan}</Info>
      <Info label="Status pemakaian">{b.status_penggunaan}</Info>
      <Info label="Tanggal perolehan">{formatTanggalIndo(b.tanggal_perolehan)}</Info>
      <Info label="Harga perolehan">{b.nilai_perolehan ? formatCurrencyID(b.nilai_perolehan, true) : 'Belum diisi'}</Info>
      <Info label="Nota pembelian">{b.nota_pembelian && <BerkasLink berkas={b.nota_pembelian} />}</Info>
      {b.nomor_sk_penghapusan && <Info label="SK penghapusan">{b.nomor_sk_penghapusan}</Info>}
    </dl>
  </div>
);

const Pemberitahuan = ({ children }) => (
  <p className="rounded-xl px-4 py-3 mb-4 text-sm bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{children}</p>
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
          {barang.perpindahan_menunggu && (
            <Pemberitahuan>Perpindahan ke <strong>{barang.perpindahan_menunggu.tujuan}</strong> menunggu persetujuan Admin BMN.</Pemberitahuan>
          )}
          {barang.usulan_penghapusan && !barang.terkunci && <Pemberitahuan>Barang sudah diusulkan untuk dihapuskan.</Pemberitahuan>}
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
