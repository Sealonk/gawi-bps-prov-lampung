import React, { useState } from 'react';
import { Archive, Armchair, Boxes, Download, Eye, FileSpreadsheet, Layers, Monitor, Pencil, QrCode, RefreshCw, Table, Trash2, X } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { getBarangs, hapusBarang, unduhExcelBarang } from '../../../../services/bmn/barangService';
import { showAlert } from '../../../../lib/sweetalert';
import BmnTable from '../../shared/BmnTable';
import BarangFilter from '../../shared/BarangFilter';
import BarangDetailModal from '../../shared/BarangDetailModal';
import NamaBarangSel from '../../shared/NamaBarangSel';
import { KondisiBadge, TerkunciBadge } from '../../shared/BmnStatusBadge';
import { useBmnAksi, useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import { pesanGalat } from '../../../../services/bmn/bmnApi';
import { unduhTemplate } from '../utils/importBarang';
import BarangFormModal from './BarangFormModal';
import UnitBulkModal from './UnitBulkModal';
import ImportExcelModal from './ImportExcelModal';
import QrLabelModal from './QrLabelModal';

const PILL = [
  { key: 'aktif', label: 'Aktif', variant: 'emerald', icon: <Boxes size={14} />, filter: { kategori: '', arsip: false } },
  { key: 'tik', label: 'TIK', variant: 'blue', icon: <Monitor size={14} />, filter: { kategori: 'tik', arsip: false } },
  { key: 'non_tik', label: 'Non-TIK', variant: 'teal', icon: <Armchair size={14} />, filter: { kategori: 'non_tik', arsip: false } },
  { key: 'arsip', label: 'Arsip Dihapuskan', variant: 'slate', icon: <Archive size={14} />, filter: { kategori: '', arsip: true } },
];

const MasterBarangTab = () => {
  const tabel = useTabel(PILL[0].filter);
  const { data, isPending, error } = useBmnQuery(['barang', tabel.params], () => getBarangs(tabel.params));
  const pillAktif = PILL.find((p) => p.filter.arsip === tabel.filter.arsip && p.filter.kategori === tabel.filter.kategori).key;
  const belumAda = data?.jumlah.aktif === 0 && !tabel.filter.arsip && !tabel.search;
  const [modal, setModal] = useState(null);
  const [terpilih, setTerpilih] = useState([]);

  const { jalankan: hapus } = useBmnAksi(hapusBarang);

  const tutup = () => setModal(null);
  const togglePilih = (barang) =>
    setTerpilih((lama) => (lama.some((b) => b.id === barang.id) ? lama.filter((b) => b.id !== barang.id) : [...lama, barang]));

  const handleLabel = () => {
    if (terpilih.length === 0) showAlert.info('Centang barang yang labelnya ingin dicetak.');
    else setModal({ jenis: 'qr', barangs: terpilih });
  };

  const handleTemplate = async () => {
    try {
      await unduhTemplate();
    } catch (err) {
      console.error('Template barang gagal dibuat:', err);
      showAlert.error('Template gagal dibuat. Silakan coba lagi.');
    }
  };

  const handleExport = async () => {
    try {
      // Halaman tidak ikut dikirim karena file memuat semua barang sesuai filter
      await unduhExcelBarang({ ...tabel.params, page: undefined, per_page: undefined });
    } catch (err) {
      showAlert.error(pesanGalat(err, 'File Excel gagal diunduh. Silakan coba lagi.'));
    }
  };

  const handleHapus = async (b) => {
    const { isConfirmed } = await showAlert.confirm({
      variant: 'danger',
      title: 'Hapus barang?',
      text: `${b.nama_barang} NUP ${b.nup} dihapus dari data master. Gunakan hanya untuk barang yang salah input.`,
      confirmButtonText: 'Ya, Hapus',
    });
    if (isConfirmed && (await hapus(b.id))) setTerpilih((lama) => lama.filter((t) => t.id !== b.id));
  };

  const columns = [
    {
      key: 'pilih',
      label: 'Pilih',
      render: (b) => (
        <input
          type="checkbox"
          aria-label={`Pilih ${b.nama_barang} NUP ${b.nup}`}
          className="size-4 accent-[var(--color-primary)]"
          disabled={b.terkunci}
          checked={terpilih.some((t) => t.id === b.id)}
          onChange={() => togglePilih(b)}
        />
      ),
    },
    {
      key: 'barang',
      label: 'Barang',
      render: (b) => <NamaBarangSel barang={b} />,
    },
    {
      key: 'tipe',
      label: 'Tipe / Jenis',
      render: (b) => <>{b.jenis_bmn}<span className="block text-xs text-gray-500 dark:text-gray-400">{b.kategori === 'tik' ? 'TIK' : 'Non-TIK'}</span></>,
    },
    { key: 'kondisi', label: 'Kondisi', render: (b) => (b.terkunci ? <TerkunciBadge /> : <KondisiBadge kondisi={b.kondisi} />) },
    {
      key: 'pemegang',
      label: 'Pemegang',
      render: (b) => b.nama_pengguna ?? <span className="text-gray-500 dark:text-gray-400">Belum Ditetapkan</span>,
    },
    { key: 'lokasi', label: 'Lokasi', render: (b) => b.lokasi_ruangan ?? '-' },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (b) => (
        <div className="flex items-center gap-3">
          <Button intent="view" className="text-action-view" title="Lihat detail" aria-label="Lihat detail" leftIcon={<Eye size={18} />} onClick={() => setModal({ jenis: 'detail', barang: b })} />
          <Button intent="edit" className="text-action-edit" title="Ubah" aria-label="Ubah" leftIcon={<Pencil size={18} />} disabled={b.terkunci} onClick={() => setModal({ jenis: 'form', barang: b })} />
          <Button intent="delete" className="text-action-delete" title="Hapus" aria-label={`Hapus ${b.nama_barang} NUP ${b.nup}`} leftIcon={<Trash2 size={18} />} disabled={b.terkunci} onClick={() => handleHapus(b)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <SummaryPillTabs
        items={PILL.map(({ key, label, variant, icon }) => ({ key, label, variant, icon, count: data?.jumlah[key] ?? 0 }))}
        activeKey={pillAktif}
        onChange={(key) => tabel.setFilter(PILL.find((p) => p.key === key).filter)}
      />
      <TableToolbar
        search={tabel.search}
        onSearchChange={tabel.setSearch}
        searchPlaceholder="Cari nama, alias, atau NUP"
        extraFilters={<BarangFilter filter={tabel.filter} onChange={tabel.setFilter} />}
        onAdd={() => setModal({ jenis: 'form' })}
        addButtonLabel="Tambah Barang"
        actionDropdownItems={[
          { key: 'bulk', label: 'Tambah Unit Bulk', icon: <Layers size={16} />, onClick: () => setModal({ jenis: 'bulk' }) },
          { key: 'import', label: 'Import Excel', icon: <FileSpreadsheet size={16} />, onClick: () => setModal({ jenis: 'import' }) },
          { key: 'kondisi', label: 'Update Kondisi', icon: <RefreshCw size={16} />, onClick: () => setModal({ jenis: 'import', mode: 'kondisi' }) },
          { key: 'export', label: 'Unduh Data Excel', icon: <Table size={16} />, onClick: handleExport },
          { key: 'template', label: 'Unduh Template Excel', icon: <Download size={16} />, onClick: handleTemplate },
          { key: 'label', label: 'Label QR Cadangan', icon: <QrCode size={16} />, onClick: handleLabel },
        ]}
      />

      {terpilih.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
          <span>{terpilih.length} barang dipilih</span>
          <Button intent="submit" leftIcon={<QrCode size={16} />} onClick={handleLabel}>Label QR Cadangan</Button>
          <Button intent="cancel" leftIcon={<X size={16} />} onClick={() => setTerpilih([])}>Batalkan pilihan</Button>
        </div>
      )}

      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong={belumAda ? 'Belum ada barang. Mulai dengan "Tambah Barang" atau "Import Excel".' : 'Tidak ada barang yang cocok.'} />

      {modal?.jenis === 'detail' && <BarangDetailModal barangId={modal.barang.id} onClose={tutup} />}
      {modal?.jenis === 'form' && <BarangFormModal barang={modal.barang} onClose={tutup} />}
      {modal?.jenis === 'bulk' && <UnitBulkModal onClose={tutup} />}
      {modal?.jenis === 'import' && <ImportExcelModal modeAwal={modal.mode} onClose={tutup} onTemplate={handleTemplate} />}
      {modal?.jenis === 'qr' && <QrLabelModal barangs={modal.barangs} onClose={tutup} />}
    </>
  );
};

export default MasterBarangTab;
