import React, { useState } from 'react';
import { Download, Eye, FileSpreadsheet, Layers, Pencil, QrCode } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import TableToolbar from '../../../../components/ui/TableToolbar';
import { getBarangs } from '../../../../services/bmn/barangService';
import { showAlert } from '../../../../lib/sweetalert';
import BmnTable from '../../shared/BmnTable';
import BarangFilter from '../../shared/BarangFilter';
import BarangDetailModal from '../../shared/BarangDetailModal';
import { KondisiBadge, TerkunciBadge } from '../../shared/BmnStatusBadge';
import { useBmnQuery, useTabel } from '../../shared/hooks/useBmn';
import { unduhTemplate } from '../utils/importBarang';
import BarangFormModal from './BarangFormModal';
import UnitBulkModal from './UnitBulkModal';
import ImportExcelModal from './ImportExcelModal';
import QrLabelModal from './QrLabelModal';

const MasterBarangTab = () => {
  const tabel = useTabel();
  const { data, isPending, error } = useBmnQuery(['barang', tabel.params], () => getBarangs(tabel.params));
  const [modal, setModal] = useState(null);
  const [terpilih, setTerpilih] = useState([]);

  const tutup = () => setModal(null);
  const togglePilih = (barang) =>
    setTerpilih((lama) => (lama.some((b) => b.id === barang.id) ? lama.filter((b) => b.id !== barang.id) : [...lama, barang]));

  const handleTemplate = async () => {
    try {
      await unduhTemplate();
    } catch {
      showAlert.error('Template gagal dibuat. Silakan coba lagi.');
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
      render: (b) => (
        <div className="min-w-48">
          <p className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</p>
        </div>
      ),
    },
    { key: 'kategori', label: 'Kategori', render: (b) => (b.kategori === 'tik' ? 'TIK' : 'Non-TIK') },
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
          <Button intent="neutral" className="text-gray-600 dark:text-gray-300" title="Label QR" aria-label="Label QR" leftIcon={<QrCode size={18} />} disabled={b.terkunci} onClick={() => setModal({ jenis: 'qr', barangs: [b] })} />
        </div>
      ),
    },
  ];

  return (
    <>
      <TableToolbar
        search={tabel.search}
        onSearchChange={tabel.setSearch}
        searchPlaceholder="Cari nama, kode, atau NUP"
        extraFilters={<BarangFilter filter={tabel.filter} onChange={tabel.setFilter} />}
        onAdd={() => setModal({ jenis: 'form' })}
        addButtonLabel="Tambah Barang"
        actionDropdownItems={[
          { key: 'bulk', label: 'Tambah Unit Bulk', icon: <Layers size={16} />, onClick: () => setModal({ jenis: 'bulk' }) },
          { key: 'import', label: 'Import Excel', icon: <FileSpreadsheet size={16} />, onClick: () => setModal({ jenis: 'import' }) },
          { key: 'template', label: 'Unduh Template Excel', icon: <Download size={16} />, onClick: handleTemplate },
        ]}
      />

      {terpilih.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
          <span>{terpilih.length} barang dipilih</span>
          <Button intent="submit" leftIcon={<QrCode size={16} />} onClick={() => setModal({ jenis: 'qr', barangs: terpilih })}>Cetak Label QR</Button>
          <Button intent="cancel" onClick={() => setTerpilih([])}>Batalkan pilihan</Button>
        </div>
      )}

      <BmnTable columns={columns} hasil={data} loading={isPending} error={error} onPageChange={tabel.setPage} kosong="Tidak ada barang yang cocok." />

      {modal?.jenis === 'detail' && <BarangDetailModal barangId={modal.barang.id} onClose={tutup} />}
      {modal?.jenis === 'form' && <BarangFormModal barang={modal.barang} onClose={tutup} />}
      {modal?.jenis === 'bulk' && <UnitBulkModal onClose={tutup} />}
      {modal?.jenis === 'import' && <ImportExcelModal onClose={tutup} onTemplate={handleTemplate} />}
      {modal?.jenis === 'qr' && <QrLabelModal barangs={modal.barangs} onClose={tutup} />}
    </>
  );
};

export default MasterBarangTab;
