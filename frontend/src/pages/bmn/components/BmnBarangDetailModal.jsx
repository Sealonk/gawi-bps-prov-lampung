import React from 'react';
import {
  Download,
  FileCheck2,
  ClipboardCheck,
  Clock,
  MapPin,
  User,
  QrCode,
  ArrowRight,
  FileText,
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
};

const KONDISI_BADGE_MAP = {
  Baik: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Rusak Ringan': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  'Rusak Berat': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

const AKTIVITAS_LABEL_MAP = {
  kondisi_berkala: 'Cek Fisik / Kondisi Berkala',
  stock_opname: 'Cek Fisik / Stock Opname',
  mutasi_pemegang: 'Mutasi Pemegang / Lokasi',
  mutasi_ruangan: 'Perpindahan Ruangan',
  pemeliharaan: 'Pasca Pemeliharaan',
};

const METODE_BADGE_MAP = {
  qr_scan: { label: 'QR Scan', cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
  manual: { label: 'Manual', cls: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200' },
  sistem: { label: 'Sistem', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
};

const BmnBarangDetailModal = ({ isOpen, onClose, item, onOpenTracking, onDownloadPdf }) => {
  if (!item) return null;

  const trackings = item.riwayats || item.trackings || item.riwayat_tracking || [];
  const kondisiClass =
    KONDISI_BADGE_MAP[item.kondisi] || 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  const bastUrl = item.bast_url || item.bast_file_url || null;
  const fotoBarangUrl = item.foto_barang_url || null;
  const pemegangNama = item.nama_pengguna || item.nama_pemegang || '-';
  const satkerNama = item.nama_satker || item.satuan_kerja?.nama || '';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rincian & Riwayat Pelacakan Aset BMN" size="lg">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b pb-3 border-gray-100 dark:border-gray-800">
          <div className="min-w-0">
            <span className="text-xs font-bold text-primary">
              {item.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'} — {item.jenis_bmn || '-'}
            </span>
            <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5 break-words">
              {item.nama_barang}
            </h3>
            <p className="text-xs text-gray-500 font-mono">
              Kode Barang: {item.kode_barang} | NUP: {item.nup}
            </p>
            {item.qr_token && (
              <p className="text-[11px] text-gray-400 font-mono flex items-center gap-1 mt-0.5">
                <QrCode size={11} />
                <span>Token QR: {item.qr_token}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${kondisiClass}`}>
              {item.kondisi || '-'}
            </span>
            {item.status_aset && item.status_aset !== 'aktif' && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200 uppercase">
                {item.status_aset}
              </span>
            )}
          </div>
        </div>

        {/* Grid Informasi Utama */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Satuan Kerja</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              [{item.satuan_kerja_kode}]{satkerNama ? ` ${satkerNama}` : ''}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Merk / Tipe</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {item.merk || '-'} {item.tipe ? `(${item.tipe})` : ''}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Nilai & Tgl Perolehan</span>
            <span className="font-bold text-gray-900 dark:text-white block">{formatRupiah(item.nilai_perolehan)}</span>
            <span className="text-[11px] text-gray-500">{formatDateIndo(item.tanggal_perolehan)}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">
              {item.kategori === 'non_tik' ? 'Nama Pengguna' : 'Nama Pemegang'}
            </span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 block">{pemegangNama}</span>
            {item.pegawai_nip_baru && (
              <span className="text-[11px] font-mono text-gray-500">NIP. {item.pegawai_nip_baru}</span>
            )}
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Lokasi / Ruangan</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.lokasi_ruangan || '-'}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Nomor BAST</span>
            <span className="font-mono font-semibold text-gray-800 dark:text-gray-200 block break-all">
              {item.bast_nomor || '-'}
            </span>
            {item.bast_tanggal && (
              <span className="text-[11px] text-gray-500">{formatDateIndo(item.bast_tanggal)}</span>
            )}
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl col-span-2 sm:col-span-2">
            <span className="text-gray-400 block font-medium">Status Penggunaan</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {item.status_penggunaan || '-'}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl col-span-2 sm:col-span-1">
            <span className="text-gray-400 block font-medium">No. / Tgl PSP</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 block">{item.no_psp || '-'}</span>
            {item.tanggal_psp && (
              <span className="text-[11px] text-gray-500">{formatDateIndo(item.tanggal_psp)}</span>
            )}
          </div>
          {(item.catatan || fotoBarangUrl) && (
            <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl col-span-2 sm:col-span-3 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-gray-400 block font-medium">Catatan Aset</span>
                <p className="text-gray-700 dark:text-gray-300 mt-0.5 whitespace-pre-wrap">
                  {item.catatan || '-'}
                </p>
              </div>
              {fotoBarangUrl && (
                <a
                  href={fotoBarangUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1 shrink-0"
                >
                  <FileText size={12} />
                  <span>Lihat Foto Aset</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Tombol Generate Otomatis PDF BAST / BHST */}
        <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-gray-900 dark:text-white">
              Dokumen Resmi Serah Terima & Stock Opname
            </p>
            <p className="text-[11px] text-gray-500">
              Cetak otomatis dokumen BAST (Pemegang) atau BHST (Hasil Cek Fisik) berformat PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {bastUrl && (
              <a
                href={bastUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1"
              >
                <Download size={13} />
                <span>Arsip BAST</span>
              </a>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onDownloadPdf?.('BHST')}
              className="flex items-center gap-1.5 text-xs"
            >
              <FileCheck2 size={14} />
              <span>PDF BHST</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onDownloadPdf?.('BAST')}
              className="flex items-center gap-1.5 text-xs"
            >
              <FileCheck2 size={14} />
              <span>PDF BAST</span>
            </Button>
          </div>
        </div>

        {/* Timeline Riwayat Tracking Kondisi & Mutasi */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
              Riwayat Pelacakan Kondisi & Mutasi ({trackings.length})
            </h4>
            {onOpenTracking && (
              <Button variant="outline" size="sm" onClick={onOpenTracking} className="flex items-center gap-1.5 text-xs">
                <ClipboardCheck size={13} />
                <span>Catat Kondisi / Mutasi</span>
              </Button>
            )}
          </div>

          {trackings.length === 0 ? (
            <div className="p-4 text-center text-xs text-gray-500 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
              Belum ada catatan riwayat perubahan kondisi atau mutasi fisik untuk aset ini.
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {trackings.map((tr, i) => {
                const kondisiSebelum = tr.kondisi_sebelum || null;
                const kondisiSesudah = tr.kondisi_sesudah || tr.kondisi_baru || tr.kondisi || '-';
                const kondisiChanged = kondisiSebelum && kondisiSebelum !== kondisiSesudah;
                const pemegangSebelum = tr.pemegang_sebelum_nama || null;
                const pemegangSesudah = tr.pemegang_sesudah_nama || tr.pemegang_baru || null;
                const pemegangChanged = pemegangSebelum && pemegangSesudah && pemegangSebelum !== pemegangSesudah;
                const lokasi = tr.lokasi_ruangan || tr.lokasi_baru || null;
                const catatan = tr.catatan || tr.keterangan || null;
                const tanggal = tr.tanggal_pencatatan || tr.tanggal_tracking || tr.created_at;
                const aktivitasLabel =
                  AKTIVITAS_LABEL_MAP[tr.jenis_aktivitas] ||
                  (tr.jenis_aktivitas ? String(tr.jenis_aktivitas).replace(/_/g, ' ') : 'Tracking BMN');
                const metodeInfo = METODE_BADGE_MAP[tr.metode_pencatatan] || null;
                const fotoBuktiUrl = tr.foto_bukti_url || null;

                return (
                  <div
                    key={tr.id || i}
                    className="p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/50 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-gray-900 dark:text-white">{aktivitasLabel}</span>
                        {metodeInfo && (
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${metodeInfo.cls}`}>
                            {metodeInfo.label}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-gray-400 flex items-center gap-1">
                        <Clock size={11} />
                        {formatDateIndo(tanggal)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-600 dark:text-gray-300">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        Kondisi:{' '}
                        {kondisiChanged ? (
                          <>
                            <span className="text-gray-500">{kondisiSebelum}</span>
                            <ArrowRight size={10} />
                            <span className="text-gray-900 dark:text-white">{kondisiSesudah}</span>
                          </>
                        ) : (
                          <span className="text-gray-900 dark:text-white">{kondisiSesudah}</span>
                        )}
                      </span>

                      {pemegangSesudah && (
                        <span className="inline-flex items-center gap-1">
                          <User size={11} />
                          {pemegangChanged ? (
                            <>
                              <span className="text-gray-400">{pemegangSebelum}</span>
                              <ArrowRight size={10} />
                              <span>{pemegangSesudah}</span>
                            </>
                          ) : (
                            <span>Pemegang: {pemegangSesudah}</span>
                          )}
                        </span>
                      )}

                      {lokasi && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} />
                          <span>Lokasi: {lokasi}</span>
                        </span>
                      )}
                    </div>

                    {tr.status_penggunaan_sesudah && (
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        Status penggunaan: {tr.status_penggunaan_sesudah}
                      </p>
                    )}

                    {catatan && <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{catatan}</p>}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] text-gray-400">
                      <span>{tr.dicatat_oleh ? `Dicatat oleh: ${tr.dicatat_oleh}` : ''}</span>
                      {fotoBuktiUrl && (
                        <a
                          href={fotoBuktiUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline font-semibold"
                        >
                          Lihat Foto Bukti
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default BmnBarangDetailModal;