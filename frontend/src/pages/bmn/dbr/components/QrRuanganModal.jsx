import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import KeteranganQr from '../../shared/KeteranganQr';
import PrintArea from '../../shared/PrintArea';
import { alamatAplikasi } from '../../shared/utils/alamat';

const alamatDbr = (token) => alamatAplikasi(`bmn/dbr/${token}`);

// Label memakai gaya inline agar hasil cetak tidak terpengaruh tema gelap aplikasi
const DaftarQr = ({ ruangans }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
    {ruangans.map((r) => (
      <div key={r.id} style={{ border: '2px solid #222', borderRadius: 10, padding: 16, textAlign: 'center', background: '#fff', color: '#111', breakInside: 'avoid', fontFamily: 'Arial, sans-serif' }}>
        <p style={{ margin: 0, fontSize: 12 }}>Daftar Barang Ruangan</p>
        <p style={{ margin: '2px 0 10px', fontSize: 17, fontWeight: 700 }}>{r.nama}</p>
        <QRCodeSVG value={alamatDbr(r.token_publik)} size={170} level="M" style={{ margin: '0 auto' }} />
        <p style={{ margin: '10px 0 0', fontSize: 11 }}>{r.lantai ? `Lantai ${r.lantai}, kode ${r.kode}` : `Kode ${r.kode}`}</p>
      </div>
    ))}
  </div>
);

/** QR untuk pintu ruangan. Alamatnya tetap sampai tokennya diganti di Master Ruangan. */
const QrRuanganModal = ({ ruangans, onClose }) => (
  <Modal isOpen onClose={onClose} title={ruangans.length === 1 ? `QR ${ruangans[0].nama}` : `QR Ruangan (${ruangans.length})`}>
    <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">Tempel di pintu ruangan. QR ini tetap berlaku walaupun barang atau DBR berubah.</p>
    <KeteranganQr className="mb-5" />
    <DaftarQr ruangans={ruangans} />
    <div className="mt-5 flex justify-end gap-2">
      <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
      <Button intent="submit" leftIcon={<Printer size={16} />} onClick={() => window.print()}>Cetak</Button>
    </div>
    <PrintArea><DaftarQr ruangans={ruangans} /></PrintArea>
  </Modal>
);

export default QrRuanganModal;
