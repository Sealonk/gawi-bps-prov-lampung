import React, { useState } from 'react';
import { History, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { formatTanggalIndo } from '../../../../lib/dateUtils';
import BarangDetailModal from '../../shared/BarangDetailModal';
import BerkasLink from '../../shared/BerkasLink';
import { Info } from '../../shared/FormField';

/** Isi satu SK. Histori setiap barang tetap dapat dibuka walaupun sudah terkunci. */
const SkDetailModal = ({ sk, onClose }) => {
  const [histori, setHistori] = useState(null);
  if (histori) return <BarangDetailModal barangId={histori} tabAwal="histori" onClose={() => setHistori(null)} />;
  return (
    <Modal isOpen onClose={onClose} title={`SK ${sk.nomor_sk}`}>
      <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Info label="Tanggal SK">{formatTanggalIndo(sk.tanggal_sk)}</Info>
        <Info label="Jumlah barang">{sk.barangs.length}</Info>
        <Info label="Dokumen">{sk.dokumen && <BerkasLink berkas={sk.dokumen} />}</Info>
      </dl>
      <ul className="mt-5 divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700">
        {sk.barangs.map((b) => (
          <li key={b.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</span>
            </span>
            <Button intent="cancel" leftIcon={<History size={16} />} onClick={() => setHistori(b.id)}>Lihat Histori</Button>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
      </div>
    </Modal>
  );
};

export default SkDetailModal;
