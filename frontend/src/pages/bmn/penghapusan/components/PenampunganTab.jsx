import React, { useState } from 'react';
import { Archive, Eye, FileSpreadsheet, Flag, Hourglass } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils';
import { showAlert } from '../../../../lib/sweetalert';
import { muatSemua } from '../../../../services/bmn/barangService';
import { batalkanUsulan, getPenampungan, tandaiDiusulkan } from '../../../../services/bmn/penghapusanService';
import BarangDetailModal from '../../shared/BarangDetailModal';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import NamaBarangSel from '../../shared/NamaBarangSel';
import { useBmnAksi, useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import { unduhExcel } from '../../shared/utils/excel';
import BarAksiMassal from './BarAksiMassal';

const PILL = [
  { key: 'semua', label: 'Semua', variant: 'slate', icon: <Archive size={14} /> },
  { key: 'belum', label: 'Belum Diusulkan', variant: 'amber', icon: <Hourglass size={14} /> },
  { key: 'diusulkan', label: 'Diusulkan', variant: 'blue', icon: <Flag size={14} /> },
];

const KOLOM_EXCEL = [
  { key: 'kode_barang', label: 'Kode Barang' },
  { key: 'nup', label: 'NUP', lebar: 10 },
  { key: 'nama_barang', label: 'Nama Barang', lebar: 34 },
  { key: 'jenis_bmn', label: 'Tipe / Jenis' },
  { key: 'merk', label: 'Merk' },
  { key: 'tanggal_perolehan', label: 'Tanggal Perolehan' },
  { key: 'nilai_perolehan', label: 'Harga Perolehan' },
  { key: 'kondisi', label: 'Kondisi' },
  { key: 'nama_pengguna', label: 'Pemegang' },
  { key: 'lokasi_ruangan', label: 'Lokasi', lebar: 30 },
  { key: 'status', label: 'Status Usulan', lebar: 30 },
];

const teksStatus = (b) =>
  b.usulan_penghapusan ? `Diusulkan ${formatTanggalIndo(b.usulan_penghapusan.pada)} oleh ${b.usulan_penghapusan.oleh}` : 'Belum diusulkan';

const StatusUsulan = ({ barang: b }) => (
  <div>
    <Badge warna={b.usulan_penghapusan ? 'biru' : 'abu'}>{b.usulan_penghapusan ? 'Diusulkan' : 'Belum diusulkan'}</Badge>
    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
      {b.usulan_penghapusan && `${formatTanggalIndo(b.usulan_penghapusan.pada)}, ${b.usulan_penghapusan.oleh}`}
      {!b.usulan_penghapusan && b.alasan_belum_bisa}
      {b.sk_draft && <span className="block">Draft SK {b.sk_draft}</span>}
    </p>
  </div>
);

/** Semua barang Rusak Berat. Barang masuk otomatis; Admin BMN mencentang lalu menandai yang diusulkan. */
const PenampunganTab = () => {
  const tabel = useTabel({ status: 'semua' });
  const { data, isPending, error } = useBmnQuery(['penampungan', tabel.params], () => getPenampungan(tabel.params));
  const [detail, setDetail] = useState(null);
  const [terpilih, setTerpilih] = useState([]);

  // Barang yang dilewati tetap tercentang, supaya terlihat mana yang belum diproses
  const opsiAksi = { onSuccess: ({ diproses }) => setTerpilih((lama) => lama.filter((id) => !diproses.includes(id))) };
  const { jalankan: usulkan, proses: prosesTandai } = useBmnAksi(tandaiDiusulkan, opsiAksi);
  const { jalankan: batalkan, proses: prosesBatal } = useBmnAksi(batalkanUsulan, opsiAksi);

  const bisaDipilih = data?.bisa_dipilih ?? [];
  const untuk = (aksi) => terpilih.filter((id) => data?.aksi_per_barang[id] === aksi);
  const [tandai, batal] = [untuk('tandai'), untuk('batalkan')];
  const semuaDipilih = bisaDipilih.length > 0 && bisaDipilih.every((id) => terpilih.includes(id));

  const togglePilih = (id) => setTerpilih((lama) => (lama.includes(id) ? lama.filter((x) => x !== id) : [...lama, id]));
  const toggleSemua = () =>
    setTerpilih((lama) => (semuaDipilih ? lama.filter((id) => !bisaDipilih.includes(id)) : [...new Set([...lama, ...bisaDipilih])]));
  const catatanLewat = (jumlah) =>
    terpilih.length > jumlah ? ` ${terpilih.length - jumlah} barang lain yang dicentang dilewati karena statusnya tidak sesuai.` : '';

  const handleTandai = async () => {
    const { isConfirmed } = await showAlert.confirm(
      `Tandai ${tandai.length} barang diusulkan?`,
      `Barang pindah ke Admin BMN di Gudang BMN. Pemegang sebelumnya tetap tercatat di histori.${catatanLewat(tandai.length)}`,
      'Ya, Tandai'
    );
    if (isConfirmed) usulkan(terpilih);
  };
  const handleBatalkan = async () => {
    const { isConfirmed } = await showAlert.confirm(
      `Batalkan usulan ${batal.length} barang?`,
      `Barang tetap di Gudang BMN dan kembali berstatus Belum Diusulkan.${catatanLewat(batal.length)}`,
      'Ya, Batalkan Usulan'
    );
    if (isConfirmed) batalkan(terpilih);
  };

  const handleExport = async () => {
    try {
      const semua = await muatSemua(getPenampungan, tabel.params);
      await unduhExcel({
        namaFile: `Usulan_Penghapusan_BMN_${toIsoDate()}.xlsx`,
        sheet: 'Usulan Penghapusan',
        kolom: KOLOM_EXCEL,
        baris: semua.map((b) => ({ ...b, status: teksStatus(b) })),
      });
    } catch (err) {
      console.error('Daftar usulan gagal diunduh:', err);
      showAlert.error('File Excel gagal dibuat. Silakan coba lagi.');
    }
  };

  const columns = [
    {
      key: 'pilih',
      label: 'Pilih',
      render: (b) => (
        <input
          type="checkbox"
          aria-label={`Pilih ${b.nama_barang} NUP ${b.nup}`}
          title={b.aksi_usulan ? undefined : b.alasan_belum_bisa ?? 'Barang ada di draft SK'}
          className="size-4 accent-[var(--color-primary)] disabled:cursor-not-allowed"
          disabled={!b.aksi_usulan}
          checked={terpilih.includes(b.id)}
          onChange={() => togglePilih(b.id)}
        />
      ),
    },
    { key: 'barang', label: 'Barang', render: (b) => <NamaBarangSel barang={b} /> },
    { key: 'pemegang', label: 'Pemegang', render: (b) => b.nama_pengguna ?? 'Belum Ditetapkan' },
    { key: 'lokasi', label: 'Lokasi', render: (b) => b.lokasi_ruangan ?? '-' },
    { key: 'status', label: 'Status usulan', render: (b) => <StatusUsulan barang={b} /> },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (b) => (
        <Button intent="view" className="text-action-view" title="Lihat detail" aria-label={`Lihat detail ${b.nama_barang} NUP ${b.nup}`} leftIcon={<Eye size={18} />} onClick={() => setDetail(b)} />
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
        searchPlaceholder="Cari barang atau pemegang"
        actions={<Button intent="submit" leftIcon={<FileSpreadsheet size={18} />} disabled={!data?.total} onClick={handleExport}>Export Excel</Button>}
      />
      <BarAksiMassal
        jumlahSemua={bisaDipilih.length}
        semuaDipilih={semuaDipilih}
        onPilihSemua={toggleSemua}
        dipilih={terpilih.length}
        tandai={tandai.length}
        batalkan={batal.length}
        proses={prosesTandai || prosesBatal}
        onTandai={handleTandai}
        onBatalkan={handleBatalkan}
        onKosongkan={() => setTerpilih([])}
      />
      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong="Tidak ada barang Rusak Berat." />
      {detail && <BarangDetailModal barangId={detail.id} onClose={() => setDetail(null)} />}
    </>
  );
};

export default PenampunganTab;
