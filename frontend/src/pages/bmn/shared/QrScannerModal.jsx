import React from 'react';
import Modal from '../../../components/ui/Modal';
import { scanBarang } from '../../../services/bmn/barangService';
import { pesanGalat } from '../../../services/bmn/bmnApi';
import { showAlert } from '../../../lib/sweetalert';
import { parseQrRuangan } from './utils/parseBmnQr';
import QrScanner from './QrScanner';

/** Memindai QR dari dalam formulir. `onBarang` menerima daftar barang yang cocok. */
const QrScannerModal = ({ isOpen, onClose, onBarang }) => {
  const handleKode = async (kode) => {
    if (parseQrRuangan(kode)) {
      showAlert.info('Ini QR ruangan.', 'Scan stiker yang menempel di barang, atau ketik kode barangnya.');
      return;
    }
    try {
      const { data } = await scanBarang(kode);
      onBarang(data);
      onClose();
    } catch (error) {
      showAlert.error(pesanGalat(error, 'Kode gagal dibaca.'));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Scan QR Barang" size="md">
      <QrScanner onKode={handleKode} />
    </Modal>
  );
};

export default QrScannerModal;
