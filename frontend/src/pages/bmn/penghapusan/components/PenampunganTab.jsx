import React, { useState } from 'react';
import { Eye, FileSpreadsheet, Flag, Undo2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Select from '../../../../components/ui/Select';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils';
import { showAlert } from '../../../../lib/sweetalert';
import { batalkanUsulan, getPenampungan, tandaiDiusulkan } from '../../../../services/bmn/penghapusanService';
import BarangDetailModal from '../../shared/BarangDetailModal';
import BmnTable from '../../shared/BmnTable';
import { Badge } from '../../shared/BmnStatusBadge';
import NamaBarangSel from '../../shared/NamaBarangSel';
import { useBmnAksi, useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import { unduhExcel } from '../../shared/utils/excel';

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

/** Semua barang Rusak Berat. Barang masuk otomatis; Admin BMN menandai yang diusulkan. */
const PenampunganTab = () => {
  const tabel = useTabel({ status: 'semua' });
  const { data, isPending, error } = useBmnQuery(['penampungan', tabel.params], () => getPenampungan(tabel.params));
  const [detail, setDetail] = useState(null);
  const { jalankan: usulkan, proses } = useBmnAksi(tandaiDiusulkan);
  const { jalankan: batalkan } = useBmnAksi(batalkanUsulan);

  const handleUsulkan = async (b) => {
    const { isConfirmed } = await showAlert.confirm(
      'Tandai diusulkan?',
      `${b.nama_barang} (NUP ${b.nup}) pindah ke Admin BMN di Gudang BMN. Pemegang sebelumnya tetap tercatat di histori.`,
      'Ya, Tandai'
    );
    if (isConfirmed) usulkan(b.id);
  };

  const handleExport = async () => {
    try {
      const { data: semua } = await getPenampungan({ ...tabel.params, page: 1, per_page: 10000 });
      await unduhExcel({
        namaFile: `Usulan_Penghapusan_BMN_${toIsoDate()}.xlsx`,
        sheet: 'Usulan Penghapusan',
        kolom: KOLOM_EXCEL,
        baris: semua.data.map((b) => ({ ...b, status: teksStatus(b) })),
      });
    } catch (err) {
      console.error('Daftar usulan gagal diunduh:', err);
      showAlert.error('File Excel gagal dibuat. Silakan coba lagi.');
    }
  };

  const columns = [
    { key: 'barang', label: 'Barang', render: (b) => <NamaBarangSel barang={b} /> },
    { key: 'pemegang', label: 'Pemegang', render: (b) => b.nama_pengguna ?? 'Belum Ditetapkan' },
    { key: 'lokasi', label: 'Lokasi', render: (b) => b.lokasi_ruangan ?? '-' },
    { key: 'status', label: 'Status usulan', render: (b) => <StatusUsulan barang={b} /> },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (b) => (
        <div className="flex items-center gap-3">
          <Button intent="view" className="text-action-view" title="Lihat detail" aria-label={`Lihat detail ${b.nama_barang} NUP ${b.nup}`} leftIcon={<Eye size={18} />} onClick={() => setDetail(b)} />
          {b.usulan_penghapusan ? (
            <Button intent="cancel" leftIcon={<Undo2 size={16} />} disabled={Boolean(b.sk_draft)} title={b.sk_draft ? 'Keluarkan dari draft SK dulu' : undefined} onClick={() => batalkan(b.id)}>Batalkan</Button>
          ) : (
            <Button intent="submit" className="whitespace-nowrap" leftIcon={<Flag size={16} />} disabled={proses || Boolean(b.alasan_belum_bisa)} onClick={() => handleUsulkan(b)}>Tandai Diusulkan</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <TableToolbar
        search={tabel.search}
        onSearchChange={tabel.setSearch}
        searchPlaceholder="Cari barang atau pemegang"
        extraFilters={
          <div className="w-full md:w-56">
            <Select aria-label="Filter status usulan" value={tabel.filter.status} onChange={(e) => tabel.setFilter({ status: e.target.value })}>
              <option value="semua">Semua ({data?.jumlah.semua ?? 0})</option>
              <option value="belum">Belum diusulkan ({data?.jumlah.belum ?? 0})</option>
              <option value="diusulkan">Diusulkan ({data?.jumlah.diusulkan ?? 0})</option>
            </Select>
          </div>
        }
        actions={<Button intent="submit" leftIcon={<FileSpreadsheet size={18} />} disabled={!data?.total} onClick={handleExport}>Export Excel</Button>}
      />
      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong="Tidak ada barang Rusak Berat." />
      {detail && <BarangDetailModal barangId={detail.id} onClose={() => setDetail(null)} />}
    </>
  );
};

export default PenampunganTab;
