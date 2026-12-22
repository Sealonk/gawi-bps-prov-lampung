import React, { useState } from 'react';
import { CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import TableToolbar from '../../components/ui/TableToolbar';
import { getPenghapusans, hapusDraftPenghapusan, selesaikanPenghapusan } from '../../services/bmn/penghapusanService';
import { formatTanggalIndo } from '../../lib/dateUtils';
import { showAlert } from '../../lib/sweetalert';
import BmnPage from './shared/BmnPage';
import BmnTable from './shared/BmnTable';
import { Badge, TerkunciBadge } from './shared/BmnStatusBadge';
import { useBmnAksi, useBmnQuery, useTabel } from './shared/hooks/useBmn';
import PenghapusanFormModal from './penghapusan/components/PenghapusanFormModal';

const TABS = [
  { key: 'semua', label: 'Semua', variant: 'slate' },
  { key: 'draf', label: 'Draft', variant: 'amber' },
  { key: 'selesai', label: 'Selesai', variant: 'emerald' },
];

const IsiPenghapusan = () => {
  const tabel = useTabel({ status: 'semua' });
  const { data, isPending, error } = useBmnQuery(['penghapusan', tabel.params], () => getPenghapusans(tabel.params));
  const [form, setForm] = useState(null);
  const { jalankan: selesaikan } = useBmnAksi(selesaikanPenghapusan);
  const { jalankan: hapus } = useBmnAksi(hapusDraftPenghapusan);

  const handleSelesai = async (h) => {
    if (!h.nomor_sk_penghapusan || !h.tanggal_penghapusan) {
      showAlert.warning('Nomor SK dan tanggal penghapusan wajib diisi dulu.');
      return;
    }
    const { isConfirmed } = await showAlert.confirm({
      variant: 'danger',
      title: `Selesaikan ${h.metode.toLowerCase()}?`,
      text: `${h.barang.nama_barang} (NUP ${h.barang.nup}) akan langsung terkunci. Barang tidak dapat diubah, dipindahkan, atau diajukan lagi. Historinya tetap tersimpan.`,
      confirmButtonText: 'Ya, Selesaikan',
    });
    if (isConfirmed) selesaikan(h.id);
  };

  const handleHapus = async (h) => {
    const { isConfirmed } = await showAlert.confirm('Hapus draft?', `Draft untuk ${h.barang.nama_barang} akan dihapus.`, 'Ya, Hapus');
    if (isConfirmed) hapus(h.id);
  };

  const columns = [
    {
      key: 'barang',
      label: 'Barang',
      render: (h) => (
        <div className="min-w-44">
          <p className="font-medium">{h.barang?.nama_barang}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{h.barang?.kode_barang}, NUP {h.barang?.nup}</p>
        </div>
      ),
    },
    { key: 'metode', label: 'Jenis', render: (h) => h.metode },
    { key: 'alasan', label: 'Alasan', className: 'min-w-48', render: (h) => h.alasan },
    {
      key: 'sk',
      label: 'Nomor SK',
      render: (h) => (
        <>
          {h.nomor_sk_penghapusan || 'Belum diisi'}
          {h.tanggal_penghapusan && <span className="block text-xs text-gray-500 dark:text-gray-400">{formatTanggalIndo(h.tanggal_penghapusan)}</span>}
        </>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (h) => (h.status === 'draf' ? <Badge warna="kuning">Draft</Badge> : <span className="inline-flex flex-wrap gap-1"><Badge warna="hijau">Selesai</Badge><TerkunciBadge /></span>),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (h) =>
        h.status === 'draf' && (
          <div className="flex items-center gap-3">
            <Button intent="submit" leftIcon={<CheckCircle2 size={16} />} onClick={() => handleSelesai(h)}>Selesaikan</Button>
            <Button intent="edit" className="text-action-edit" title="Ubah" aria-label="Ubah draft" leftIcon={<Pencil size={18} />} onClick={() => setForm(h)} />
            <Button intent="delete" className="text-action-delete" title="Hapus" aria-label="Hapus draft" leftIcon={<Trash2 size={18} />} onClick={() => handleHapus(h)} />
          </div>
        ),
    },
  ];

  return (
    <Card>
      <SummaryPillTabs
        items={TABS.map((t) => ({ ...t, count: data?.jumlah[t.key] }))}
        activeKey={tabel.filter.status}
        onChange={(status) => tabel.setFilter({ status })}
      />
      <TableToolbar
        search={tabel.search}
        onSearchChange={tabel.setSearch}
        searchPlaceholder="Cari barang atau nomor SK"
        actions={<Button intent="submit" leftIcon={<Plus size={18} />} onClick={() => setForm({})}>Buat Penghapusan</Button>}
      />
      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong="Belum ada data penghapusan." />
      {form && <PenghapusanFormModal penghapusan={form} onClose={() => setForm(null)} />}
    </Card>
  );
};

const BmnPenghapusan = () => (
  <BmnPage
    title="Penghapusan / Pemusnahan"
    subtitle="Khusus Admin BMN, untuk barang Rusak Berat. Barang terkunci setelah proses selesai."
    icon="delete_forever"
    izin="penghapusan"
  >
    <IsiPenghapusan />
  </BmnPage>
);

export default BmnPenghapusan;
