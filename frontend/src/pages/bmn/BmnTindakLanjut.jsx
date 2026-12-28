import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Clock, Cpu, FileSpreadsheet, Files, HandHelping, PackageCheck, UserCog, Wrench } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import { JENIS, LABEL_JENIS, LABEL_POSISI, POSISI, SLA_HARI_KERJA } from '../../constants/bmnDemo';
import { getTindakLanjuts } from '../../services/bmn/tindakLanjutService';
import BmnPage from './shared/BmnPage';
import BmnTable from './shared/BmnTable';
import { PosisiBadge, SlaBadge } from './shared/BmnStatusBadge';
import { NamaBarang, PenulisRekomendasi } from './shared/PengajuanRingkas';
import { useBmnQuery, useTabel } from './shared/hooks/useBmn';
import RekapPemeliharaanModal from './tindak-lanjut/components/RekapPemeliharaanModal';

const VARIAN = { admin_ti: 'blue', admin_bmn: 'amber', rekanan: 'violet', ditunda: 'slate', serah_kembali: 'teal', dipinjam: 'indigo', selesai: 'emerald' };
const IKON = { admin_ti: Cpu, admin_bmn: UserCog, rekanan: Wrench, ditunda: Clock, serah_kembali: PackageCheck, dipinjam: HandHelping, selesai: CheckCircle2 };
const ikonPosisi = (posisi) => React.createElement(IKON[posisi], { size: 14 });
const TABS = [
  { key: 'semua', label: 'Semua', variant: 'slate', icon: <Files size={14} /> },
  // Draft belum dikirim, jadi tidak masuk daftar tindak lanjut
  ...Object.values(POSISI).filter((p) => p !== POSISI.DRAFT).map((p) => ({ key: p, label: LABEL_POSISI[p], variant: VARIAN[p], icon: ikonPosisi(p) })),
];

const RekomendasiTi = ({ pengajuan: p }) => {
  if (p.jenis_pengajuan !== JENIS.PEMELIHARAAN || p.kategori !== 'tik') return <span className="text-gray-500 dark:text-gray-400">Tidak perlu</span>;
  if (!p.rekomendasi_tim_ti) return <span className="text-amber-800 dark:text-amber-300">Belum diisi</span>;
  return (
    <>
      <p className="line-clamp-3" title={p.rekomendasi_tim_ti}>{p.rekomendasi_tim_ti}</p>
      <PenulisRekomendasi pengajuan={p} />
    </>
  );
};

const BmnTindakLanjut = () => {
  const navigate = useNavigate();
  const [rekap, setRekap] = useState(false);
  const tabel = useTabel({ posisi: 'semua' });
  const { data, isPending, error } = useBmnQuery(['tindak-lanjut', tabel.params], () => getTindakLanjuts(tabel.params));

  const columns = [
    { key: 'barang', label: 'Barang', render: (p) => <NamaBarang pengajuan={p} /> },
    {
      key: 'pengajuan',
      label: 'Pengajuan',
      render: (p) => (
        <div className="whitespace-nowrap">
          <p className="font-medium">{LABEL_JENIS[p.jenis_pengajuan]}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{p.nomor_pengajuan}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{p.pemohon_nama}</p>
        </div>
      ),
    },
    {
      key: 'posisi',
      label: 'Posisi',
      render: (p) => (
        <div>
          <PosisiBadge posisi={p.posisi} status={p.status} />
          {p.posisi === POSISI.REKANAN && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{p.rekanan?.nama}</p>}
        </div>
      ),
    },
    { key: 'rekomendasi', label: 'Rekomendasi Tim TI', className: 'min-w-56 max-w-72', render: (p) => <RekomendasiTi pengajuan={p} /> },
    { key: 'sla', label: 'Lama proses', render: (p) => <SlaBadge sla={p.sla} /> },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (p) => <Button intent="cancel" leftIcon={<ClipboardCheck size={16} />} onClick={() => navigate(`/bmn/tindak-lanjut/${p.id}`)}>Buka</Button>,
    },
  ];

  return (
    <BmnPage title="Tindak Lanjut BMN" subtitle={`Proses pengajuan sampai selesai. Warna merah berarti sudah lebih dari ${SLA_HARI_KERJA} hari kerja.`} icon="fact_check" izin="tindak_lanjut">
      <Card>
        <SummaryPillTabs
          items={TABS.map((t) => ({ ...t, count: data?.jumlah[t.key] ?? 0 }))}
          activeKey={tabel.filter.posisi}
          onChange={(posisi) => tabel.setFilter({ posisi })}
        />
        <TableToolbar
          search={tabel.search}
          onSearchChange={tabel.setSearch}
          searchPlaceholder="Cari barang atau pemohon"
          extraFilters={
            <>
              <div className="w-full md:w-48">
                <Select aria-label="Filter layanan" value={tabel.filter.jenis ?? ''} onChange={(e) => tabel.setFilter({ jenis: e.target.value })}>
                  <option value="">Semua Layanan</option>
                  {Object.entries(LABEL_JENIS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </Select>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={Boolean(tabel.filter.hanyaLewat)} onChange={(e) => tabel.setFilter({ hanyaLewat: e.target.checked })} />
                Hanya lebih dari {SLA_HARI_KERJA} hari kerja
              </label>
            </>
          }
          actions={<Button intent="submit" leftIcon={<FileSpreadsheet size={18} />} onClick={() => setRekap(true)}>Rekap Pemeliharaan</Button>}
        />
        <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} isMerah={(p) => p.sla.lewat} kosong="Tidak ada pengajuan pada posisi ini." />
      </Card>
      {rekap && <RekapPemeliharaanModal onClose={() => setRekap(false)} />}
    </BmnPage>
  );
};

export default BmnTindakLanjut;
