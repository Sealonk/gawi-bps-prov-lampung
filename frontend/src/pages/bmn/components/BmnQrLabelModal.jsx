import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

const BmnQrLabelModal = ({ isOpen, onClose, items = [] }) => {
  const [qrMap, setQrMap] = useState({});

  useEffect(() => {
    if (!isOpen || !items.length) return;
    let cancelled = false;

    const buildQrs = async () => {
      const nextMap = {};
      for (const item of items) {
        const payload =
          item.qr_url ||
          item.qr_token ||
          JSON.stringify({
            satker: item.nama_satker || item.satuan_kerja_kode || 'BPS',
            nup: item.nup,
            kode: item.kode_barang,
            barang: item.nama_barang,
          });
        try {
          nextMap[item.id] = await QRCode.toDataURL(payload, {
            width: 240,
            margin: 1,
            color: { dark: '#000000', light: '#ffffff' },
          });
        } catch (err) {
          console.error('QR generation failed', err);
        }
      }
      if (!cancelled) setQrMap(nextMap);
    };

    buildQrs();
    return () => { cancelled = true; };
  }, [isOpen, items]);

  if (!items.length) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Cetak Label Stiker Fisik BMN (${items.length} Unit)`}
      size={items.length > 1 ? 'lg' : 'md'}
    >
      <div className="space-y-4">
        <style>{`
          @media print {
            body * { visibility: hidden; }
            #bmn-sticker-print-grid, #bmn-sticker-print-grid * { visibility: visible; }
            #bmn-sticker-print-grid {
              position: absolute; left: 10px; top: 10px; width: 100%;
              display: grid; grid-template-columns: repeat(2, 320px); gap: 12px;
              background: white !important; color: black !important;
            }
            .bmn-sticker-card {
              border: 2px solid #000 !important; padding: 10px !important;
              break-inside: avoid; background: white !important;
            }
          }
        `}</style>

        <p className="text-xs text-gray-500 dark:text-gray-400">
          Tempelkan stiker label QR pada bodi perangkat utama dan adaptor charger agar aset tidak tertukar saat kegiatan lapangan.
        </p>

        <div
          id="bmn-sticker-print-grid"
          className={`grid gap-3 max-h-[60vh] overflow-y-auto p-1 ${items.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="bmn-sticker-card border-2 border-dashed border-gray-300 dark:border-gray-600 p-3.5 rounded-2xl bg-white text-gray-900 shadow-xs"
            >
              <div className="border-b-2 border-gray-900 pb-1.5 mb-2 flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-black tracking-widest text-gray-500 uppercase">BADAN PUSAT STATISTIK</p>
                  <p className="text-[11px] font-bold text-gray-900 leading-tight">
                    {item.nama_satker || (item.satuan_kerja_kode ? `BPS Satker ${item.satuan_kerja_kode}` : 'BPS PROVINSI LAMPUNG')}
                  </p>
                </div>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-gray-900 text-white uppercase">
                  {item.kategori === 'tik' ? 'BMN TIK' : 'NON-TIK'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {qrMap[item.id] ? (
                  <img src={qrMap[item.id]} alt={`QR ${item.nup}`} className="size-20 object-contain border border-gray-300 rounded-lg p-0.5 shrink-0" />
                ) : (
                  <div className="size-20 bg-gray-100 flex items-center justify-center text-[10px] text-gray-400">QR...</div>
                )}

                <div className="text-left space-y-0.5 flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">{item.nama_barang}</p>
                  <p className="text-[10px] text-gray-600 truncate">{item.merk} {item.tipe ? `(${item.tipe})` : ''}</p>
                  <div className="pt-0.5 text-[10px] font-mono leading-tight text-gray-800">
                    <p><span className="text-gray-500">NUP :</span> <strong className="text-gray-900">{item.nup}</strong></p>
                    <p><span className="text-gray-500">KODE:</span> {item.kode_barang}</p>
                  </div>
                  <p className="text-[10px] text-gray-600 truncate pt-0.5 border-t border-gray-200 mt-1">
                    <strong>Pemegang:</strong> {item.nama_pengguna || item.nama_pemegang || 'Tersedia di Satker'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-800">
          <span className="text-[11px] text-gray-400">Ukuran standar stiker: 70mm x 35mm</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
            <Button variant="primary" size="sm" onClick={() => window.print()} className="flex items-center gap-1.5">
              <Printer size={14} /><span>Cetak ({items.length}) Stiker</span>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default BmnQrLabelModal;