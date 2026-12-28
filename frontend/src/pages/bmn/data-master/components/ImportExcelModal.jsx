import React, { useState } from 'react';
import { PackagePlus, RefreshCw } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import SummaryPillTabs from '../../../../components/ui/SummaryPillTabs';
import ImportBarangPanel from './ImportBarangPanel';
import UpdateKondisiPanel from './UpdateKondisiPanel';

const MODE = [
  { key: 'barang', label: 'Barang Baru', icon: <PackagePlus size={14} />, variant: 'blue' },
  { key: 'kondisi', label: 'Update Kondisi', icon: <RefreshCw size={14} />, variant: 'amber' },
];

/** Import Excel dengan dua mode: mendaftarkan barang baru, atau hanya memperbarui kondisi. */
const ImportExcelModal = ({ modeAwal = 'barang', onClose, onTemplate }) => {
  const [mode, setMode] = useState(modeAwal);
  return (
    <Modal isOpen onClose={onClose} title="Import Excel Barang BMN" size="xl">
      <SummaryPillTabs items={MODE} activeKey={mode} onChange={setMode} />
      {mode === 'barang' ? <ImportBarangPanel onClose={onClose} onTemplate={onTemplate} /> : <UpdateKondisiPanel onClose={onClose} />}
    </Modal>
  );
};

export default ImportExcelModal;
