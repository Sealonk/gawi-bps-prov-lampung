import React, { useState } from 'react';
import { CircleCheck, CircleSlash, Pencil, Trash2, Wrench } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { getRekanans, hapusRekanan } from '../../../../services/bmn/rekananService';
import { showAlert } from '../../../../lib/sweetalert';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import { useBmnAksi, useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import RekananFormModal from './RekananFormModal';

const PILL = [
  { key: 'semua', label: 'Semua', variant: 'slate', icon: <Wrench size={14} /> },
  { key: 'aktif', label: 'Aktif', variant: 'emerald', icon: <CircleCheck size={14} /> },
  { key: 'nonaktif', label: 'Nonaktif', variant: 'rose', icon: <CircleSlash size={14} /> },
];

const MasterRekananTab = () => {
  const tabel = useTabel({ status: 'semua' });
  const { data, isPending, error } = useBmnQuery(['rekanan', tabel.params], () => getRekanans(tabel.params));
  const [form, setForm] = useState(null);
  const { jalankan: hapus } = useBmnAksi(hapusRekanan);

  const handleHapus = async (rekanan) => {
    const { isConfirmed } = await showAlert.confirm('Hapus rekanan?', `${rekanan.nama} akan dihapus dari data master.`, 'Ya, Hapus');
    if (isConfirmed) hapus(rekanan.id);
  };

  const columns = [
    { key: 'nama', label: 'Nama rekanan', render: (r) => <span className="font-medium">{r.nama}</span> },
    { key: 'bidang', label: 'Bidang', render: (r) => r.bidang || '-' },
    { key: 'kontak', label: 'Kontak', render: (r) => <>{r.kontak || '-'}<span className="block text-xs text-gray-500 dark:text-gray-400">{r.telepon}</span></> },
    { key: 'alamat', label: 'Alamat', render: (r) => r.alamat || '-' },
    { key: 'aktif', label: 'Status', render: (r) => <Badge warna={r.aktif ? 'hijau' : 'abu'}>{r.aktif ? 'Aktif' : 'Nonaktif'}</Badge> },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (r) => (
        <div className="flex items-center gap-3">
          <Button intent="edit" className="text-action-edit" title="Ubah" aria-label={`Ubah ${r.nama}`} leftIcon={<Pencil size={18} />} onClick={() => setForm(r)} />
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
      <TableToolbar search={tabel.search} onSearchChange={tabel.setSearch} searchPlaceholder="Cari nama atau bidang" onAdd={() => setForm({})} addButtonLabel="Tambah Rekanan" />
      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong={tabel.search ? 'Tidak ada rekanan yang cocok.' : 'Belum ada rekanan.'} />
      {form && <RekananFormModal rekanan={form} onClose={() => setForm(null)} />}
    </>
  );
};

export default MasterRekananTab;
