import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, FilePen, Files, HandHelping, Loader, Pencil, Plus, Trash2, XCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import { LABEL_JENIS } from '../../constants/bmnDemo';
import { getPengajuans, hapusDraft } from '../../services/bmn/pengajuanService';
import { formatTanggalIndo } from '../../lib/dateUtils';
import { showAlert } from '../../lib/sweetalert';
import BmnPage from './shared/BmnPage';
import BmnTable from './shared/BmnTable';
import { PosisiBadge } from './shared/BmnStatusBadge';
import { NamaBarang } from './shared/PengajuanRingkas';
import TombolScanQr from './shared/TombolScanQr';
import { useBmnAksi, useBmnQuery, useTabel } from './shared/hooks/useBmn';
import PengajuanDetailModal from './pengajuan/components/PengajuanDetailModal';

const TABS = [
  { key: 'semua', label: 'Semua', variant: 'slate', icon: <Files size={14} /> },
  { key: 'draf', label: 'Draft', variant: 'amber', icon: <FilePen size={14} /> },
  { key: 'proses', label: 'Diproses', variant: 'blue', icon: <Loader size={14} /> },
  { key: 'dipinjam', label: 'Dipinjam', variant: 'indigo', icon: <HandHelping size={14} /> },
  { key: 'selesai', label: 'Selesai', variant: 'emerald', icon: <CheckCircle2 size={14} /> },
  { key: 'ditolak', label: 'Ditolak', variant: 'rose', icon: <XCircle size={14} /> },
];
const URL_FORMULIR = '/bmn/pengajuan/formulir';

const BmnPengajuan = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabel = useTabel({ kelompok: 'semua' });
  const { data, isPending, error } = useBmnQuery(['pengajuan', tabel.params], () => getPengajuans(tabel.params));
  const { jalankan: hapus } = useBmnAksi(hapusDraft);
  const detailId = searchParams.get('detail');

  const handleHapus = async (p) => {
    const { isConfirmed } = await showAlert.confirm('Hapus draft?', `Draft ${p.nomor_pengajuan} akan dihapus.`, 'Ya, Hapus');
    if (isConfirmed) hapus(p.id);
  };

  const columns = [
    {
      key: 'nomor',
      label: 'Nomor',
      render: (p) => (
        <div className="whitespace-nowrap">
          <p className="font-medium">{p.nomor_pengajuan}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{formatTanggalIndo(p.tanggal_mulai)}</p>
        </div>
      ),
    },
    { key: 'layanan', label: 'Layanan', render: (p) => LABEL_JENIS[p.jenis_pengajuan] },
    { key: 'barang', label: 'Barang', render: (p) => <NamaBarang pengajuan={p} /> },
    { key: 'pemohon', label: 'Pemohon', render: (p) => p.pemohon_nama },
    { key: 'posisi', label: 'Posisi', render: (p) => <PosisiBadge posisi={p.posisi} status={p.status} /> },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (p) =>
        p.status === 'draf' ? (
          <div className="flex items-center gap-3">
            <Button intent="edit" className="text-action-edit" title="Lanjutkan draft" aria-label={`Lanjutkan draft ${p.nomor_pengajuan}`} leftIcon={<Pencil size={18} />} onClick={() => navigate(`${URL_FORMULIR}?draft=${p.id}`)} />
            <Button intent="delete" className="text-action-delete" title="Hapus draft" aria-label={`Hapus draft ${p.nomor_pengajuan}`} leftIcon={<Trash2 size={18} />} onClick={() => handleHapus(p)} />
          </div>
        ) : (
          <Button intent="view" className="text-action-view" title="Lihat detail" aria-label={`Lihat detail ${p.nomor_pengajuan}`} leftIcon={<Eye size={18} />} onClick={() => setSearchParams({ detail: p.id })} />
        ),
    },
  ];

  return (
    <BmnPage title="Pengajuan BMN" subtitle="Ajukan perbaikan, peminjaman, pengembalian, penyerahan, atau usulan barang baru." icon="assignment_add" actions={<TombolScanQr />}>
      <Card>
        <SummaryPillTabs
          items={TABS.map((t) => ({ ...t, count: data?.jumlah[t.key] }))}
          activeKey={tabel.filter.kelompok}
          onChange={(kelompok) => tabel.setFilter({ kelompok })}
        />
        <TableToolbar
          search={tabel.search}
          onSearchChange={tabel.setSearch}
          searchPlaceholder="Cari nomor atau barang"
          extraFilters={
            <div className="w-full md:w-48">
              <Select aria-label="Filter layanan" value={tabel.filter.jenis ?? ''} onChange={(e) => tabel.setFilter({ jenis: e.target.value })}>
                <option value="">Semua Layanan</option>
                {Object.entries(LABEL_JENIS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </Select>
            </div>
          }
          actions={<Button intent="submit" leftIcon={<Plus size={18} />} onClick={() => navigate(URL_FORMULIR)}>Buat Pengajuan</Button>}
        />
        <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong="Belum ada pengajuan." />
      </Card>
      {detailId && <PengajuanDetailModal id={detailId} onClose={() => setSearchParams({}, { replace: true })} />}
    </BmnPage>
  );
};

export default BmnPengajuan;
