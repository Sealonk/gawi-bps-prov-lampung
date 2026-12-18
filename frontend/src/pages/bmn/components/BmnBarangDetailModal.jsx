import React from 'react';
import { Download, FileCheck2, ClipboardCheck, Clock, MapPin, User } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(val) || 0);

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const BmnBarangDetailModal = ({ isOpen, onClose, item, onOpenTracking, onDownloadPdf }) => {
  if (!item) return null;
  const trackings = item.riwayats || item.trackings || item.riwayat_tracking || [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rincian & Riwayat Pelacakan Aset BMN" size="lg">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b pb-3 border-gray-100 dark:border-gray-800">
          <div>
            <span className="text-xs font-bold text-primary">
              {item.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'} — {item.jenis_bmn}
            </span>
            <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">{item.nama_barang}</h3>
            <p className="text-xs text-gray-500 font-mono">
              Kode Barang: {item.kode_barang} | NUP: {item.nup}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              {item.kondisi}
            </span>
          </div>
        </div>

        {/* Grid Informasi Utama */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Satuan Kerja</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">[{item.satuan_kerja_kode}] {item.nama_satker}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Merk / Tipe</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.merk || '-'} {item.tipe ? `(${item.tipe})` : ''}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Nilai & Tgl Perolehan</span>
            <span className="font-bold text-gray-900 dark:text-white block">{formatRupiah(item.nilai_perolehan)}</span>
            <span className="text-[11px] text-gray-500">{formatDateIndo(item.tanggal_perolehan)}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">{item.kategori === 'non_tik' ? 'Nama Pengguna' : 'Nama Pemegang'}</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.nama_pemegang || item.nama_pengguna || '-'}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Lokasi / Ruangan</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.lokasi_ruangan || '-'}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Nomor BAST</span>
            <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{item.bast_nomor || '-'}</span>
          </div>
        </div>

        {/* Tombol Generate Otomatis PDF BAST / BHST */}
        <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-gray-900 dark:text-white">Dokumen Resmi Serah Terima & Stock Opname</p>
            <p className="text-[11px] text-gray-500">Cetak otomatis dokumen BAST (Pemegang) atau BHST (Hasil Cek Fisik) berformat PDF.</p>
          </div>
          <div className="flex items-center gap-2">
            {item.bast_url && (
              <a href={item.bast_url} target="_blank" rel="noreferrer" className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1">
                <Download size={13} /><span>Arsip BAST</span>
              </a>
            )}
            <Button variant="secondary" size="sm" onClick={() => onDownloadPdf('bhst')} className="flex items-center gap-1.5 text-xs">
              <FileCheck2 size={14} /><span>PDF BHST</span>
            </Button>
            <Button variant="primary" size="sm" onClick={() => onDownloadPdf('bast')} className="flex items-center gap-1.5 text-xs">
              <FileCheck2 size={14} /><span>PDF BAST</span>
            </Button>
          </div>
        </div>

        {/* Timeline Riwayat Tracking Kondisi & Mutasi */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
              Riwayat Pelacakan Kondisi & Mutasi ({trackings.length})
            </h4>
            <Button variant="outline" size="sm" onClick={onOpenTracking} className="flex items-center gap-1.5 text-xs">
              <ClipboardCheck size={13} /><span>Catat Kondisi / Mutasi</span>
            </Button>
          </div>

          {trackings.length === 0 ? (
            <div className="p-4 text-center text-xs text-gray-500 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
              Belum ada catatan riwayat perubahan kondisi atau mutasi fisik untuk aset ini.
            </div>
          ) : (
            <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
              {trackings.map((tr, i) => (
                <div key={tr.id || i} className="p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/50 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 dark:text-white">
                      Kondisi: {tr.kondisi_baru || tr.kondisi}
                    </span>
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <Clock size={11} />{formatDateIndo(tr.tanggal_tracking || tr.created_at)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] text-gray-600 dark:text-gray-300">
                    {tr.pemegang_baru && <span className="flex items-center gap-1"><User size={11} />Pemegang: {tr.pemegang_baru}</span>}
                    {tr.lokasi_baru && <span className="flex items-center gap-1"><MapPin size={11} />Lokasi: {tr.lokasi_baru}</span>}
                  </div>
                  {tr.keterangan && <p className="text-gray-500 dark:text-gray-400">{tr.keterangan}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
};

export default BmnBarangDetailModal;