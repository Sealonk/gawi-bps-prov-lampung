import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { Info, Printer, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import PrintArea from '../../shared/PrintArea';
import { alamatAplikasi } from '../../shared/utils/alamat';

const alamatScan = (token) => alamatAplikasi(`bmn/scan/${token}`);

// Label memakai gaya inline agar hasil cetak tidak terpengaruh tema gelap aplikasi
const DaftarLabel = ({ barangs }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
    {barangs.map((b) => (
      <div key={b.id} style={{ display: 'flex', gap: 10, alignItems: 'center', border: '1px solid #333', borderRadius: 6, padding: 10, background: '#fff', color: '#111', breakInside: 'avoid' }}>
        <QRCodeSVG value={alamatScan(b.qr_token)} size={84} level="M" />
        <div style={{ fontSize: 11, lineHeight: 1.4, minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 12 }}>{b.nama_barang}</strong>
          <span style={{ display: 'block' }}>{b.kode_barang}.{b.nup}</span>
          <span style={{ display: 'block' }}>{b.qr_token}</span>
        </div>
      </div>
    ))}
  </div>
);

const QrLabelModal = ({ barangs, onClose }) => (
  <Modal isOpen onClose={onClose} title={`Label QR Cadangan (${barangs.length} barang)`}>
    <p className="mb-4 flex items-start gap-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
      <Info size={18} className="shrink-0 mt-0.5" />
      <span>
        Stiker resmi barang memakai SIMAN / KPKNL. Label ini hanya cadangan internal.{' '}
        <Link to="/bmn/monitoring?kelompok=ruangan" className="font-semibold underline">Buka QR Ruangan (DBR)</Link>
      </span>
    </p>
    <DaftarLabel barangs={barangs} />
    <div className="mt-5 flex justify-end gap-2">
      <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
      <Button intent="submit" leftIcon={<Printer size={16} />} onClick={() => window.print()}>Cetak</Button>
    </div>
    <PrintArea><DaftarLabel barangs={barangs} /></PrintArea>
  </Modal>
);

export default QrLabelModal;
