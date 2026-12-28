import React, { useState } from 'react';
import { ArrowLeftRight, Cpu, History, Images, Info as InfoIcon, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { getBarang } from '../../../services/bmn/barangService';
import { LABEL_POSISI } from '../../../constants/bmnDemo';
import { formatCurrencyID, formatTanggalIndo } from '../../../lib/dateUtils';
import { KondisiBadge, SlaBadge, TerkunciBadge } from './BmnStatusBadge';
import BerkasLink from './BerkasLink';
import { FotoPerbesar } from './FotoLightbox';
import { Info } from './FormField';
import GaleriFoto from './GaleriFoto';
import NavHalaman from './NavHalaman';
import RiwayatTimeline from './RiwayatTimeline';
import SoftwarePanel from './SoftwarePanel';
import { useBmnQuery } from './hooks/useBmn';
import { susunGaleri } from './utils/galeri';

const Ringkasan = ({ barang: b }) => (
  <div className="flex flex-col gap-5 sm:flex-row">
    <div className="shrink-0 sm:w-72">
      <FotoPerbesar berkas={b.foto} tipe={b.jenis_bmn} label={`Foto ${b.nama_barang}`} className="aspect-[4/3] w-full" />
      <p className="mt-1.5 text-center text-xs text-gray-600 dark:text-gray-400">{b.foto ? 'Klik foto untuk memperbesar' : 'Foto belum diunggah'}</p>
    </div>
    <dl className="grid flex-1 content-start grid-cols-2 gap-4">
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

/** Detail barang: ringkasan, histori lengkap, galeri foto, dan software. Hanya untuk dibaca. */
const BarangDetailModal = ({ barangId, tabAwal = 'ringkasan', onClose, onPindah }) => {
  const [tab, setTab] = useState(tabAwal);
  const { data: barang, error } = useBmnQuery(['barang', barangId], () => getBarang(barangId), { placeholderData: undefined });

  const galeri = barang ? susunGaleri(barang) : [];
  const tabs = [
    { key: 'ringkasan', label: 'Ringkasan', Ikon: InfoIcon },
    { key: 'histori', label: 'Histori', Ikon: History, count: barang?.riwayats.length },
    { key: 'galeri', label: 'Galeri Foto', Ikon: Images, count: galeri.length },
    ...(barang?.kategori === 'tik' ? [{ key: 'software', label: 'Software', Ikon: Cpu, count: barang.software.length }] : []),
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
          <NavHalaman items={tabs} aktif={tab} onChange={setTab} label="Bagian detail barang" />
          {tab === 'ringkasan' && <Ringkasan barang={barang} />}
          {tab === 'histori' && <RiwayatTimeline riwayats={barang.riwayats} />}
          {tab === 'galeri' && <GaleriFoto foto={galeri} />}
          {tab === 'software' && <SoftwarePanel software={barang.software} />}
        </>
      )}
      <div className="mt-6 flex justify-end">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
      </div>
    </Modal>
  );
};

export default BarangDetailModal;
