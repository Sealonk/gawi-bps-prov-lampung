import QRCode from 'qrcode';

/**
 * Utilitas unduh QR Code Aktivitas Pegawai dalam format PNG maupun PDF (A4 multi-halaman).
 */

const slugifyName = (value = '') =>
    String(value)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'pegawai';

const triggerDownload = (blobOrUrl, filename) => {
    const isBlob = blobOrUrl instanceof Blob;
    const url = isBlob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (isBlob) {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
};

/** Memecah teks panjang menjadi beberapa baris sesuai batas lebar kanvas. */
const wrapText = (ctx, text, maxWidth, maxLines = 2) => {
    const words = String(text || '').trim().split(/\s+/);
    const lines = [];
    let current = '';

    for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
            current = test;
        } else {
            if (current) lines.push(current);
            current = word;
            if (lines.length === maxLines - 1) break;
        }
    }
    if (current && lines.length < maxLines) lines.push(current);

    if (lines.length === maxLines && words.length > 0) {
        let last = lines[maxLines - 1];
        while (last.length > 3 && ctx.measureText(`${last}...`).width > maxWidth) {
            last = last.slice(0, -1);
        }
        if (lines.join(' ').length < String(text || '').trim().length) {
            lines[maxLines - 1] = `${last}...`;
        }
    }
    return lines;
};

/** Menggambar kotak sudut membulat pada kanvas. */
const drawRoundedRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
};

/** Menggambar satu kartu QR pegawai ke konteks kanvas pada koordinat (x, y, w, h). */
const drawQrCard = async (ctx, pegawai, url, x, y, w, h) => {
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d1d5db';
    ctx.stroke();

    const qrSize = Math.floor(Math.min(w - 56, h - 132));
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, url, {
        width: qrSize,
        margin: 1,
        color: { dark: '#111827', light: '#ffffff' },
    });

    const qrX = x + Math.floor((w - qrSize) / 2);
    const qrY = y + 22;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    ctx.fillStyle = '#111827';
    ctx.font = '600 20px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const nameLines = wrapText(ctx, pegawai.nama, w - 32, 2);
    let textY = qrY + qrSize + 14;
    nameLines.forEach((line) => {
        ctx.fillText(line, x + w / 2, textY);
        textY += 24;
    });

    ctx.fillStyle = '#6b7280';
    ctx.font = '500 16px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(pegawai.nip_baru || '-', x + w / 2, textY + 4);
    ctx.restore();
};

/** Mengunduh satu kartu QR pegawai sebagai gambar PNG beresolusi tinggi. */
export const downloadSingleQrPng = async (pegawai, url) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await drawQrCard(ctx, pegawai, url, 30, 30, 540, 660);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    triggerDownload(blob, `qr-aktivitas-${slugifyName(pegawai.nama)}-${pegawai.nip_baru}.png`);
};

/** Merender sekumpulan kartu QR ke array kanvas halaman A4 (3 kolom x 4 baris = 12 kartu/halaman). */
const renderA4PageCanvases = async (pegawaiList, getUrl) => {
    const COLS = 3;
    const ROWS = 4;
    const PER_PAGE = COLS * ROWS;
    const PAGE_W = 1240;
    const PAGE_H = 1754;
    const MARGIN_X = 56;
    const MARGIN_Y = 56;
    const GAP_X = 28;
    const GAP_Y = 28;
    const CARD_W = Math.floor((PAGE_W - MARGIN_X * 2 - GAP_X * (COLS - 1)) / COLS);
    const CARD_H = Math.floor((PAGE_H - MARGIN_Y * 2 - GAP_Y * (ROWS - 1)) / ROWS);

    const canvases = [];
    for (let start = 0; start < pegawaiList.length; start += PER_PAGE) {
        const chunk = pegawaiList.slice(start, start + PER_PAGE);
        const canvas = document.createElement('canvas');
        canvas.width = PAGE_W;
        canvas.height = PAGE_H;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, PAGE_W, PAGE_H);

        for (let i = 0; i < chunk.length; i++) {
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const x = MARGIN_X + col * (CARD_W + GAP_X);
            const y = MARGIN_Y + row * (CARD_H + GAP_Y);
            await drawQrCard(ctx, chunk[i], getUrl(chunk[i]), x, y, CARD_W, CARD_H);
        }

        canvases.push(canvas);
    }

    return canvases;
};

/** Mengunduh kartu QR (tunggal atau massal) sebagai file gambar PNG. */
export const downloadBulkQrPng = async (pegawaiList, getUrl, filenameBase = 'pegawai') => {
    if (!pegawaiList || pegawaiList.length === 0) return;

    if (pegawaiList.length === 1) {
        await downloadSingleQrPng(pegawaiList[0], getUrl(pegawaiList[0]));
        return;
    }

    const pages = await renderA4PageCanvases(pegawaiList, getUrl);
    for (let i = 0; i < pages.length; i++) {
        const blob = await new Promise((resolve) => pages[i].toBlob(resolve, 'image/png'));
        if (!blob) continue;
        const suffix = pages.length > 1 ? `-hal-${i + 1}` : '';
        triggerDownload(blob, `qr-aktivitas-${slugifyName(filenameBase)}${suffix}.png`);
    }
};

/** Mengonversi data URL JPEG menjadi Uint8Array biner. */
const dataUrlToBytes = (dataUrl) => {
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
};

/**
 * Menyusun dokumen PDF 1.4 multi-halaman A4 dari daftar gambar JPEG halaman kanvas.
 */
const buildPdfFromJpegPages = (jpegPages) => {
    const encoder = new TextEncoder();
    const parts = [];
    const offsets = [0];
    let currentOffset = 0;

    const pushBytes = (bytes) => {
        parts.push(bytes);
        currentOffset += bytes.length;
    };
    const pushStr = (str) => pushBytes(encoder.encode(str));

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    // Nomor objek: 1 = Catalog, 2 = Pages, setiap halaman butuh 3 objek (Page, Contents, Image XObject)
    const pageObjIds = jpegPages.map((_, idx) => 3 + idx * 3);

    const addObj = (id, writeBody) => {
        offsets[id] = currentOffset;
        pushStr(`${id} 0 obj\n`);
        writeBody();
        pushStr('\nendobj\n');
    };

    addObj(1, () => pushStr('<< /Type /Catalog /Pages 2 0 R >>'));
    addObj(2, () =>
        pushStr(`<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`)
    );

    const A4_W = 595.28;
    const A4_H = 841.89;

    jpegPages.forEach((page, idx) => {
        const pageId = 3 + idx * 3;
        const contentId = pageId + 1;
        const imgId = pageId + 2;
        const imgName = `/Im${idx}`;

        addObj(pageId, () =>
            pushStr(
                `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] ` +
                    `/Resources << /XObject << ${imgName} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`
            )
        );

        const contentStream = `q\n${A4_W} 0 0 ${A4_H} 0 0 cm\n${imgName} Do\nQ\n`;
        addObj(contentId, () => {
            pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream`);
        });

        addObj(imgId, () => {
            pushStr(
                `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
                    `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`
            );
            pushBytes(page.bytes);
            pushStr('\nendstream');
        });
    });

    const xrefOffset = currentOffset;
    const totalObjs = 2 + jpegPages.length * 3;
    pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= totalObjs; id++) {
        pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    return new Blob(parts, { type: 'application/pdf' });
};

/** Mengunduh kartu QR (tunggal atau massal) sebagai dokumen PDF siap pakai. */
export const downloadBulkQrPdf = async (pegawaiList, getUrl, filenameBase = 'pegawai') => {
    if (!pegawaiList || pegawaiList.length === 0) return;

    const pages = await renderA4PageCanvases(pegawaiList, getUrl);
    const jpegPages = pages.map((canvas) => ({
        width: canvas.width,
        height: canvas.height,
        bytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)),
    }));

    const pdfBlob = buildPdfFromJpegPages(jpegPages);
    triggerDownload(pdfBlob, `qr-aktivitas-${slugifyName(filenameBase)}.pdf`);
};
