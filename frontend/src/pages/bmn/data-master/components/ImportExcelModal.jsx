import React, { useState } from 'react';
import { PackagePlus, RefreshCw } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import NavHalaman from '../../shared/NavHalaman';
import ImportBarangPanel from './ImportBarangPanel';
import UpdateKondisiPanel from './UpdateKondisiPanel';

const MODE = [
  { key: 'barang', label: 'Barang Baru', Ikon: PackagePlus },
  { key: 'kondisi', label: 'Update Kondisi', Ikon: RefreshCw },
];

/** Import Excel dengan dua mode: mendaftarkan barang baru, atau hanya memperbarui kondisi. */
const ImportExcelModal = ({ modeAwal = 'barang', onClose, onTemplate }) => {
  const [mode, setMode] = useState(modeAwal);
  return (
    <Modal isOpen onClose={onClose} title="Import Excel Barang BMN" size="xl">
      <NavHalaman items={MODE} aktif={mode} onChange={setMode} label="Jenis import" />
      {mode === 'barang' ? <ImportBarangPanel onClose={onClose} onTemplate={onTemplate} /> : <UpdateKondisiPanel onClose={onClose} />}
    </Modal>
  );
};

export default ImportExcelModal;
