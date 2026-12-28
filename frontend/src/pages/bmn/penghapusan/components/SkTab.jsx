import React, { useState } from 'react';
import { CheckCircle2, FilePen, Files, List, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { formatTanggalIndo } from '../../../../lib/dateUtils';
import { showAlert } from '../../../../lib/sweetalert';
import { getSkPenghapusans, hapusDraftSk, selesaikanSk } from '../../../../services/bmn/penghapusanService';
import BerkasLink from '../../shared/BerkasLink';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import { useBmnAksi, useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import SkDetailModal from './SkDetailModal';
import SkFormModal from './SkFormModal';

const PILL = [
  { key: 'semua', label: 'Semua', variant: 'slate', icon: <Files size={14} /> },
  { key: 'draf', label: 'Draft', variant: 'amber', icon: <FilePen size={14} /> },
  { key: 'selesai', label: 'Selesai', variant: 'emerald', icon: <CheckCircle2 size={14} /> },
];

/** Satu SK dapat memuat banyak barang yang sudah diusulkan. */
const SkTab = () => {
  const tabel = useTabel({ status: 'semua' });
  const { data, isPending, error } = useBmnQuery(['sk-penghapusan', tabel.params], () => getSkPenghapusans(tabel.params));
  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState(null);
  const { jalankan: selesaikan, proses } = useBmnAksi(selesaikanSk);
  const { jalankan: hapus } = useBmnAksi(hapusDraftSk);

  const handleSelesai = async (sk) => {
    const { isConfirmed } = await showAlert.confirm({
      variant: 'danger',
      title: `Hapuskan ${sk.barangs.length} barang?`,
      text: `Semua barang pada SK ${sk.nomor_sk} terkunci dan tidak dapat diubah, dipindahkan, atau diajukan lagi. Historinya tetap tersimpan.`,
      confirmButtonText: 'Ya, Selesaikan',
    });
    if (isConfirmed) selesaikan(sk.id);
  };

  const handleHapus = async (sk) => {
    const { isConfirmed } = await showAlert.confirm('Hapus draft SK?', `Draft ${sk.nomor_sk} dihapus. Barangnya tetap berstatus Diusulkan.`, 'Ya, Hapus');
    if (isConfirmed) hapus(sk.id);
  };

  const columns = [
    {
      key: 'nomor',
      label: 'Nomor SK',
      render: (sk) => <><p className="font-medium">{sk.nomor_sk}</p><p className="text-xs text-gray-500 dark:text-gray-400">{formatTanggalIndo(sk.tanggal_sk)}</p></>,
    },
    {
      key: 'barang',
      label: 'Barang',
      render: (sk) => (
        <div className="min-w-48">
          <p>{sk.barangs.length} barang</p>
          <p className="line-clamp-2 text-xs text-gray-500 dark:text-gray-400">{sk.barangs.map((b) => `${b.nama_barang} (NUP ${b.nup})`).join(', ')}</p>
        </div>
      ),
    },
    { key: 'dokumen', label: 'Dokumen', render: (sk) => (sk.dokumen ? <BerkasLink berkas={sk.dokumen} label="Buka Dokumen" /> : 'Tidak ada') },
    { key: 'status', label: 'Status', render: (sk) => <Badge warna={sk.status === 'draf' ? 'kuning' : 'hijau'}>{sk.status === 'draf' ? 'Draft' : 'Selesai, barang dihapuskan'}</Badge> },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (sk) => (
        <div className="flex items-center gap-3">
          <Button intent="cancel" className="whitespace-nowrap" leftIcon={<List size={16} />} onClick={() => setDetail(sk)}>Lihat Barang</Button>
          {sk.status === 'draf' && (
            <>
              <Button intent="submit" leftIcon={<CheckCircle2 size={16} />} disabled={proses} onClick={() => handleSelesai(sk)}>Selesaikan</Button>
              <Button intent="edit" className="text-action-edit" title="Ubah" aria-label={`Ubah SK ${sk.nomor_sk}`} leftIcon={<Pencil size={18} />} onClick={() => setForm(sk)} />
              <Button intent="delete" className="text-action-delete" title="Hapus" aria-label={`Hapus SK ${sk.nomor_sk}`} leftIcon={<Trash2 size={18} />} onClick={() => handleHapus(sk)} />
            </>
          )}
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
      <TableToolbar
        search={tabel.search}
        onSearchChange={tabel.setSearch}
        searchPlaceholder="Cari nomor SK atau barang"
        actions={<Button intent="submit" leftIcon={<Plus size={18} />} onClick={() => setForm({})}>Buat SK Penghapusan</Button>}
      />
      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong="Belum ada SK penghapusan." />
      {form && <SkFormModal sk={form} onClose={() => setForm(null)} />}
      {detail && <SkDetailModal sk={detail} onClose={() => setDetail(null)} />}
    </>
  );
};

export default SkTab;
