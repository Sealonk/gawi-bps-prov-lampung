import React from 'react';
import Modal from '../../../components/ui/Modal';
import { scanBarang } from '../../../services/bmn/barangService';
import { showAlert } from '../../../lib/sweetalert';
import QrScanner from './QrScanner';

/** Memindai QR dari dalam formulir. `onBarang` menerima daftar barang yang cocok. */
const QrScannerModal = ({ isOpen, onClose, onBarang }) => {
  const handleKode = async (kode) => {
    try {
      const { data } = await scanBarang(kode);
      onBarang(data);
      onClose();
    } catch (error) {
      showAlert.error(error.response?.data?.message ?? 'Kode gagal dibaca.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Scan QR Barang" size="md">
      <QrScanner onKode={handleKode} />
    </Modal>
  );
};

export default QrScannerModal;
