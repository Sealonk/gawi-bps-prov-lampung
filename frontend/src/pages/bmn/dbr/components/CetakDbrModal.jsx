import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import PrintArea from '../../shared/PrintArea';
import DbrDokumen from './DbrDokumen';

/** Pratinjau dan cetak DBR untuk ditandatangani. */
const CetakDbrModal = ({ dbr, onClose }) => {
  const [denganPemegang, setDenganPemegang] = useState(false);
  const dokumen = <DbrDokumen dbr={dbr} denganPemegang={denganPemegang} />;
  return (
    <Modal isOpen onClose={onClose} title="Cetak DBR">
      <label className="mb-4 flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
        <input type="checkbox" checked={denganPemegang} onChange={(e) => setDenganPemegang(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
        <span>Tampilkan nama pemegang. Bila hasil cetak ini diunggah, namanya terlihat oleh siapa pun yang scan QR di pintu.</span>
      </label>
      <div className="rounded-lg border border-gray-200 dark:border-gray-600 bg-white p-6 overflow-x-auto">{dokumen}</div>
      <div className="mt-5 flex justify-end gap-2">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
        <Button intent="submit" leftIcon={<Printer size={16} />} onClick={() => window.print()}>Cetak</Button>
      </div>
      <PrintArea>{dokumen}</PrintArea>
    </Modal>
  );
};

export default CetakDbrModal;
