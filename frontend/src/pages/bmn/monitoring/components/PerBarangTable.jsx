import React from 'react';
import { ArrowLeftRight, Eye } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { getBarangs } from '../../../../services/bmn/barangService';
import BmnTable from '../../shared/BmnTable';
import NamaBarangSel from '../../shared/NamaBarangSel';
import { KondisiBadge, PosisiBadge, SlaBadge, TerkunciBadge } from '../../shared/BmnStatusBadge';
import { useBmnQuery } from '../../shared/hooks/useBmn';

const PerBarangTable = ({ tabel, onDetail, onPindah }) => {
  const { data, isPending, error } = useBmnQuery(['barang', tabel.params], () => getBarangs(tabel.params));

  const columns = [
    {
      key: 'barang',
      label: 'Barang',
      render: (b) => <NamaBarangSel barang={b} />,
    },
    { key: 'tipe', label: 'Tipe / Jenis', render: (b) => b.jenis_bmn },
    { key: 'kondisi', label: 'Kondisi', render: (b) => (b.terkunci ? <TerkunciBadge /> : <KondisiBadge kondisi={b.kondisi} />) },
    { key: 'pemegang', label: 'Pemegang', render: (b) => b.nama_pengguna ?? <span className="text-gray-500 dark:text-gray-400">Belum Ditetapkan</span> },
    {
      key: 'lokasi',
      label: 'Lokasi',
      render: (b) => (
        <>
          {b.lokasi_ruangan ?? '-'}
          {b.perpindahan_menunggu && <span className="block text-xs text-amber-800 dark:text-amber-300">Menunggu persetujuan ke {b.perpindahan_menunggu.tujuan}</span>}
        </>
      ),
    },
    {
      key: 'proses',
      label: 'Pengajuan aktif',
      render: (b) =>
        b.tiket_aktif ? (
          <div className="flex flex-col items-start gap-1">
            <PosisiBadge posisi={b.tiket_aktif.posisi} />
            {b.tiket_aktif.sla.hari !== null && <SlaBadge sla={b.tiket_aktif.sla} />}
          </div>
        ) : '-',
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (b) => (
        <div className="flex items-center gap-3">
          <Button intent="view" className="text-action-view" title="Lihat detail dan histori" aria-label={`Lihat detail ${b.nama_barang} NUP ${b.nup}`} leftIcon={<Eye size={18} />} onClick={() => onDetail(b)} />
          <Button
            intent="edit"
            className="text-action-edit"
            title={b.larangan.perpindahan ?? 'Barang Berpindah'}
            aria-label={`Barang berpindah ${b.nama_barang} NUP ${b.nup}`}
            leftIcon={<ArrowLeftRight size={18} />}
            disabled={Boolean(b.larangan.perpindahan)}
            onClick={() => onPindah(b)}
          />
        </div>
      ),
    },
  ];

  return (
    <BmnTable
      columns={columns}
      hasil={data}
      loading={isPending}
      error={error}
      onPageChange={tabel.setPage}
      isMerah={(b) => b.tiket_aktif?.sla.lewat}
      kosong="Tidak ada barang yang cocok."
    />
  );
};

export default PerBarangTable;
