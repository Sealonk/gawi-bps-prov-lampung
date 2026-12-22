import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Printer, Loader2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

const QR_BATCH_SIZE = 16;

const getItemKey = (item, idx) => String(item?.id ?? item?.qr_token ?? idx);

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getQrPayload = (item) =>
  item.qr_scan_url ||
  item.qr_url ||
  item.qr_token ||
  JSON.stringify({
    satker: item.nama_satker || item.satuan_kerja_kode || 'BPS',
    nup: item.nup,
    kode: item.kode_barang,
    barang: item.nama_barang,
  });

const getSatkerLabel = (item) =>
  item.nama_satker || (item.satuan_kerja_kode ? `BPS Satker ${item.satuan_kerja_kode}` : 'BPS PROVINSI LAMPUNG');

const getPemegangLabel = (item) => item.nama_pengguna || item.nama_pemegang || 'Tersedia di Satker';

const buildPrintDocumentHtml = (items, qrMap) => {
  const cardsHtml = items
    .map((item, idx) => {
      const key = getItemKey(item, idx);
      const qrSrc = qrMap[key] || '';
      const kategoriBadge = item.kategori === 'tik' ? 'BMN TIK' : 'NON-TIK';
      const merkTipe = `${item.merk || ''}${item.tipe ? ` (${item.tipe})` : ''}`.trim();

      return `
        <div class="sticker-card">
          <div class="sticker-header">
            <div class="sticker-org">
              <div class="org-top">BADAN PUSAT STATISTIK</div>
              <div class="org-name">${escapeHtml(getSatkerLabel(item))}</div>
            </div>
            <span class="sticker-badge">${escapeHtml(kategoriBadge)}</span>
          </div>
          <div class="sticker-body">
            <div class="qr-box">
              ${qrSrc ? `<img src="${qrSrc}" alt="QR ${escapeHtml(item.nup)}" />` : '<div class="qr-empty">-</div>'}
            </div>
            <div class="meta-box">
              <div class="meta-title">${escapeHtml(item.nama_barang || '-')}</div>
              ${merkTipe ? `<div class="meta-sub">${escapeHtml(merkTipe)}</div>` : ''}
              <div class="meta-code">
                <div><span>NUP :</span> <strong>${escapeHtml(item.nup ?? '-')}</strong></div>
                <div><span>KODE:</span> ${escapeHtml(item.kode_barang ?? '-')}</div>
              </div>
              <div class="meta-holder"><strong>Pemegang:</strong> ${escapeHtml(getPemegangLabel(item))}</div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Label QR BMN (${items.length} Unit)</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      background: #ffffff;
      color: #111827;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4mm;
      width: 100%;
    }
    .sticker-card {
      border: 1.5px solid #111827;
      border-radius: 6px;
      padding: 3mm;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
      overflow: hidden;
    }
    .sticker-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 6px;
      border-bottom: 1.5px solid #111827;
      padding-bottom: 2px;
      margin-bottom: 5px;
    }
    .org-top {
      font-size: 7px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #4b5563;
      text-transform: uppercase;
    }
    .org-name {
      font-size: 9px;
      font-weight: 700;
      color: #111827;
      line-height: 1.2;
    }
    .sticker-badge {
      font-size: 7px;
      font-weight: 700;
      padding: 2px 5px;
      border-radius: 3px;
      background: #111827;
      color: #ffffff;
      text-transform: uppercase;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .sticker-body {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .qr-box {
      width: 22mm;
      height: 22mm;
      border: 1px solid #d1d5db;
      border-radius: 4px;
      padding: 1px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr-box img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .qr-empty {
      font-size: 8px;
      color: #9ca3af;
    }
    .meta-box {
      flex: 1;
      min-width: 0;
      text-align: left;
    }
    .meta-title {
      font-size: 9.5px;
      font-weight: 700;
      color: #111827;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .meta-sub {
      font-size: 8px;
      color: #4b5563;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-bottom: 2px;
    }
    .meta-code {
      font-family: "Courier New", Courier, monospace;
      font-size: 8px;
      line-height: 1.25;
      color: #1f2937;
    }
    .meta-code span {
      color: #6b7280;
    }
    .meta-holder {
      font-size: 8px;
      color: #374151;
      border-top: 1px solid #e5e7eb;
      margin-top: 3px;
      padding-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  </style>
</head>
<body>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`;
};

const BmnQrLabelModal = ({ isOpen, onClose, items = [] }) => {
  const [qrMap, setQrMap] = useState({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const printIframeRef = useRef(null);
  const cleanupTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
      if (printIframeRef.current?.parentNode) {
        printIframeRef.current.parentNode.removeChild(printIframeRef.current);
        printIframeRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !items.length) {
      setQrMap({});
      setIsGenerating(false);
      setProgress({ done: 0, total: 0 });
      return;
    }

    let cancelled = false;

    const buildQrs = async () => {
      setIsGenerating(true);
      setQrMap({});
      setProgress({ done: 0, total: items.length });

      const nextMap = {};

      for (let i = 0; i < items.length; i += QR_BATCH_SIZE) {
        if (cancelled) return;
        const chunk = items.slice(i, i + QR_BATCH_SIZE);

        const results = await Promise.all(
          chunk.map(async (item, offset) => {
            const key = getItemKey(item, i + offset);
            try {
              const url = await QRCode.toDataURL(getQrPayload(item), {
                width: 240,
                margin: 1,
                color: { dark: '#000000', light: '#ffffff' },
              });
              return [key, url];
            } catch (err) {
              console.error('QR generation failed', err);
              return [key, null];
            }
          })
        );

        results.forEach(([key, url]) => {
          if (url) nextMap[key] = url;
        });

        if (!cancelled) {
          setProgress({ done: Math.min(i + chunk.length, items.length), total: items.length });
          setQrMap({ ...nextMap });
        }
      }

      if (!cancelled) {
        setIsGenerating(false);
      }
    };

    buildQrs();
    return () => { cancelled = true; };
  }, [isOpen, items]);

  const handlePrintAll = async () => {
    if (!items.length || isGenerating) return;

    try {
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
      if (printIframeRef.current?.parentNode) {
        printIframeRef.current.parentNode.removeChild(printIframeRef.current);
        printIframeRef.current = null;
      }

      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      printIframeRef.current = iframe;

      const iframeDoc = iframe.contentWindow?.document;
      if (!iframeDoc) {
        window.print();
        return;
      }

      iframeDoc.open();
      iframeDoc.write(buildPrintDocumentHtml(items, qrMap));
      iframeDoc.close();

      const imgs = Array.from(iframeDoc.images || []);
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              })
        )
      );

      if (iframeDoc.fonts?.ready) {
        try {
          await iframeDoc.fonts.ready;
        } catch {
          // Abaikan jika browser tidak mendukung FontFaceSet
        }
      }

      const iframeWin = iframe.contentWindow;
      const removeIframe = () => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        if (printIframeRef.current === iframe) printIframeRef.current = null;
      };

      iframeWin.addEventListener('afterprint', removeIframe, { once: true });
      cleanupTimerRef.current = setTimeout(removeIframe, 60000);

      setTimeout(() => {
        iframeWin.focus();
        iframeWin.print();
      }, 100);
    } catch (err) {
      console.error('Iframe print failed, falling back to window.print', err);
      window.print();
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Cetak Label Stiker Fisik BMN (${items.length} Unit)`}
      size={items.length > 1 ? 'lg' : 'md'}
    >
      {!items.length ? (
        <div className="space-y-4 py-4 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Tidak ada aset BMN aktif yang sesuai dengan filter untuk dicetak.
          </p>
          <div className="flex justify-center">
            <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <style>{`
            @media print {
              body * { visibility: hidden; }
              #bmn-sticker-print-grid, #bmn-sticker-print-grid * { visibility: visible; }
              #bmn-sticker-print-grid {
                position: absolute; left: 0; top: 0; width: 100%;
                max-height: none !important; overflow: visible !important; height: auto !important;
                display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;
                background: white !important; color: black !important;
              }
              .bmn-sticker-card {
                border: 2px solid #000 !important; padding: 10px !important;
                break-inside: avoid; page-break-inside: avoid; background: white !important;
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
            {items.map((item, idx) => {
              const key = getItemKey(item, idx);
              return (
                <div
                  key={key}
                  className="bmn-sticker-card border-2 border-dashed border-gray-300 dark:border-gray-600 p-3.5 rounded-2xl bg-white text-gray-900 shadow-xs"
                >
                  <div className="border-b-2 border-gray-900 pb-1.5 mb-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[9px] font-black tracking-widest text-gray-500 uppercase">BADAN PUSAT STATISTIK</p>
                      <p className="text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {getSatkerLabel(item)}
                      </p>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-gray-900 text-white uppercase shrink-0">
                      {item.kategori === 'tik' ? 'BMN TIK' : 'NON-TIK'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {qrMap[key] ? (
                      <img src={qrMap[key]} alt={`QR ${item.nup}`} className="size-20 object-contain border border-gray-300 rounded-lg p-0.5 shrink-0" />
                    ) : (
                      <div className="size-20 bg-gray-100 flex items-center justify-center text-[10px] text-gray-400 shrink-0">QR...</div>
                    )}

                    <div className="text-left space-y-0.5 flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{item.nama_barang}</p>
                      <p className="text-[10px] text-gray-600 truncate">{item.merk} {item.tipe ? `(${item.tipe})` : ''}</p>
                      <div className="pt-0.5 text-[10px] font-mono leading-tight text-gray-800">
                        <p><span className="text-gray-500">NUP :</span> <strong className="text-gray-900">{item.nup}</strong></p>
                        <p><span className="text-gray-500">KODE:</span> {item.kode_barang}</p>
                      </div>
                      <p className="text-[10px] text-gray-600 truncate pt-0.5 border-t border-gray-200 mt-1">
                        <strong>Pemegang:</strong> {getPemegangLabel(item)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <span className="text-[11px] text-gray-400">
              {isGenerating
                ? `Menyiapkan QR Code (${progress.done}/${progress.total})...`
                : 'Ukuran standar stiker: 70mm x 35mm (tata letak cetak A4, 2 kolom)'}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handlePrintAll}
                disabled={isGenerating}
                className="flex items-center gap-1.5"
              >
                {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Printer size={14} />}
                <span>{isGenerating ? `Memuat (${progress.done}/${progress.total})` : `Cetak (${items.length}) Stiker`}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default BmnQrLabelModal;