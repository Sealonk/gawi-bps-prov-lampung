import React, { useState } from 'react';
import { CircleCheck, CircleSlash, DoorOpen, Pencil, QrCode, RefreshCw, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { getRuangans, gantiTokenRuangan, hapusRuangan } from '../../../../services/bmn/ruanganService';
import { showAlert } from '../../../../lib/sweetalert';
import QrRuanganModal from '../../dbr/components/QrRuanganModal';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import { useBmnAksi, useBmnPeran, useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import RuanganFormModal from './RuanganFormModal';

const PILL = [
  { key: 'semua', label: 'Semua', variant: 'slate', icon: <DoorOpen size={14} /> },
  { key: 'aktif', label: 'Aktif', variant: 'emerald', icon: <CircleCheck size={14} /> },
  { key: 'nonaktif', label: 'Nonaktif', variant: 'rose', icon: <CircleSlash size={14} /> },
];

const MasterRuanganTab = () => {
  const { lintasSatker } = useBmnPeran();
  const tabel = useTabel({ status: 'semua' });
  const { data, isPending, error } = useBmnQuery(['ruangan', tabel.params], () => getRuangans(tabel.params));
  const [form, setForm] = useState(null);
  const [qr, setQr] = useState(null);
  const { jalankan: hapus } = useBmnAksi(hapusRuangan);
  const { jalankan: gantiToken } = useBmnAksi(gantiTokenRuangan);

  const handleHapus = async (ruangan) => {
    const { isConfirmed } = await showAlert.confirm('Hapus ruangan?', `${ruangan.label} akan dihapus dari data master.`, 'Ya, Hapus');
    if (isConfirmed) hapus(ruangan.id);
  };
  const handleGantiToken = async (ruangan) => {
    const { isConfirmed } = await showAlert.confirm({
      variant: 'danger',
      title: `Ganti QR ${ruangan.nama}?`,
      text: 'QR yang sudah tertempel di pintu langsung tidak berlaku. Cetak dan tempel QR yang baru.',
      confirmButtonText: 'Ya, Ganti QR',
    });
    if (isConfirmed) gantiToken(ruangan.id);
  };

  const columns = [
    {
      key: 'nama',
      label: 'Ruangan',
      render: (r) => (
        <>
          <span className="font-medium">{r.nama}</span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">
            {r.lantai && `Lantai ${r.lantai}, `}kode {r.kode}{lintasSatker && `, satker ${r.satuan_kerja_kode}`}
          </span>
        </>
      ),
    },
    { key: 'penanggung_jawab', label: 'Penanggung jawab', render: (r) => r.penanggung_jawab_nama || '-' },
    { key: 'jumlah', label: 'Jumlah barang', render: (r) => r.jumlah_barang },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <span className="inline-flex flex-wrap gap-1">
          <Badge warna={r.aktif ? 'hijau' : 'abu'}>{r.aktif ? 'Aktif' : 'Nonaktif'}</Badge>
          {r.is_gudang && <Badge warna="biru">Gudang</Badge>}
        </span>
      ),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (r) => (
        <div className="flex items-center gap-3">
          <Button intent="view" className="text-action-view" title="Cetak QR pintu" aria-label={`Cetak QR ${r.nama}`} leftIcon={<QrCode size={18} />} onClick={() => setQr([r])} />
          <Button intent="edit" className="text-action-edit" title="Ubah" aria-label={`Ubah ${r.nama}`} leftIcon={<Pencil size={18} />} onClick={() => setForm(r)} />
          <Button intent="edit" className="text-action-edit" title="Ganti QR yang bocor" aria-label={`Ganti QR ${r.nama}`} leftIcon={<RefreshCw size={18} />} onClick={() => handleGantiToken(r)} />
          <Button intent="delete" className="text-action-delete" title="Hapus" aria-label={`Hapus ${r.nama}`} leftIcon={<Trash2 size={18} />} onClick={() => handleHapus(r)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <SummaryPillTabs
        items={PILL.map((p) => ({ ...p, count: data?.jumlah[p.key] ?? 0 }))}
        activeKey={tabel.filter.status}
        onChange={(status) => tabel.setFilter({ status })}
      />
      <TableToolbar search={tabel.search} onSearchChange={tabel.setSearch} searchPlaceholder="Cari nama, kode, atau penanggung jawab" onAdd={() => setForm({})} addButtonLabel="Tambah Ruangan" />
      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong={tabel.search ? 'Tidak ada ruangan yang cocok.' : 'Belum ada ruangan.'} />
      {form && <RuanganFormModal ruangan={form} onClose={() => setForm(null)} />}
      {qr && <QrRuanganModal ruangans={qr} onClose={() => setQr(null)} />}
    </>
  );
};

export default MasterRuanganTab;
