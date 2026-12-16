/**
 * Membuka jendela cetak (iframe tersembunyi) untuk daftar kartu QR pegawai terpilih.
 */
export const printSelectedQrCards = (pegawaiList, onDone) => {
    setTimeout(() => {
        const imgs = pegawaiList.map((p) => ({
            nama: p.nama,
            nip: p.nip_baru,
            src: document.querySelector(`[data-qr="${p.nip_baru}"] canvas`)?.toDataURL('image/png') || '',
        }));

        const html = `<!doctype html><html><head><meta charset="utf-8"><title>QR Pegawai</title>
        <style>
          body{font-family:system-ui,sans-serif;margin:16px}
          .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
          .card{border:1px solid #d1d5db;border-radius:10px;padding:12px;text-align:center;break-inside:avoid}
          .card img{width:140px;height:140px}
          .nama{margin:8px 0 0;font-size:13px;font-weight:600}
          .nip{font-size:11px;color:#6b7280}
        </style></head><body><div class="grid">${imgs
            .map((p) => `<div class="card"><img src="${p.src}" alt=""><p class="nama">${p.nama}</p><p class="nip">${p.nip}</p></div>`)
            .join('')}</div></body></html>`;

        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
        document.body.appendChild(frame);
        frame.contentWindow.document.write(html);
        frame.contentWindow.document.close();
        frame.contentWindow.focus();
        frame.contentWindow.print();
        setTimeout(() => frame.remove(), 1000);
        onDone?.();
    }, 50);
};
