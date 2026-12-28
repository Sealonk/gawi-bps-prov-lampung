import React from 'react';
import { createPortal } from 'react-dom';

const cssCetak = (lanskap) => `
@media print {
  body > *:not(#bmn-area-cetak) { display: none !important; }
  html, body { overflow: visible !important; height: auto !important; background: #fff !important; }
  #bmn-area-cetak { display: block !important; }
  @page { size: A4${lanskap ? ' landscape' : ''}; margin: 15mm; }
}`;

/** Salinan isi yang hanya terlihat saat `window.print()`; bagian lain halaman disembunyikan. */
const PrintArea = ({ children, lanskap = false }) =>
  createPortal(
    <div id="bmn-area-cetak" style={{ display: 'none' }}>
      <style>{cssCetak(lanskap)}</style>
      {children}
    </div>,
    document.body
  );

export default PrintArea;
