import React, { useState, useEffect } from 'react';
import { RefreshCw, FileCheck2, Download } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { JENIS_PENGAJUAN_LABELS, STATUS_LABELS } from '../BmnPengajuan';

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const BmnPengajuanApprovalModal = ({ isOpen, onClose, item, action, isSubmitting, onSubmit }) => {
  const [approvalData, setApprovalData] = useState({ catatan_admin: '', bast_nomor: '' });
  const [bastFile, setBastFile] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setApprovalData({ catatan_admin: '', bast_nomor: '' });
      setBastFile(null);
    }
  }, [isOpen]);

  if (!item) return null;
  const isPemusnahan = item.jenis_pengajuan === 'penghapusan';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={action === 'approve' ? 'Persetujuan Pengajuan BMN' : 'Penolakan Pengajuan BMN'} size="lg">
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(approvalData, bastFile); }} className="space-y-4">
        <p className="text-xs text-gray-600 dark:text-gray-400">
          {action === 'approve'
            ? `Anda akan menyetujui permohonan ${item.nomor_pengajuan} (${item.nama_barang}).`
            : `Masukkan alasan penolakan permohonan ${item.nomor_pengajuan}.`}
        </p>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            {action === 'approve' ? 'Catatan Persetujuan (Opsional)' : 'Alasan Penolakan *'}
          </label>
          <textarea
            rows={3}
            placeholder={action === 'approve' ? 'Catatan verifikator...' : 'Alasan penolakan...'}
            value={approvalData.catatan_admin}
            onChange={(e) => setApprovalData({ ...approvalData, catatan_admin: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            required={action === 'reject'}
          />
        </div>

        {action === 'approve' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isPemusnahan ? 'Nomor Berita Acara Pemusnahan / Penghapusan' : 'Nomor BAST (Serah Terima)'}
              </label>
              <input
                type="text"
                placeholder={isPemusnahan ? 'Contoh: BA-PEMUSNAHAN/1800/2026/004' : 'Contoh: BAST-BMN/1800/2026/020'}
                value={approvalData.bast_nomor}
                onChange={(e) => setApprovalData({ ...approvalData, bast_nomor: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isPemusnahan ? 'Unggah Berita Acara Pemusnahan (PDF / JPG)' : 'Unggah Berkas BAST Bertanda Tangan (PDF / JPG)'}
              </label>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setBastFile(e.target.files?.[0] || null)} className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary" />
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" variant={action === 'approve' ? 'primary' : 'danger'} size="sm" disabled={isSubmitting} className="flex items-center gap-2">
            {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
            <span>{action === 'approve' ? 'Konfirmasi Setujui' : 'Konfirmasi Tolak'}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export const BmnPengajuanDetailModal = ({ isOpen, onClose, item, onDownloadPdf }) => {
  if (!item) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Pengajuan BMN" size="lg">
      <div className="space-y-4">
        <div className="flex items-start justify-between border-b pb-3 border-gray-100 dark:border-gray-800">
          <div>
            <span className="font-mono text-sm font-bold text-primary">{item.nomor_pengajuan}</span>
            <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">{item.nama_barang}</h3>
            <p className="text-xs text-gray-500">Diajukan pada {formatDateIndo(item.created_at)} oleh {item.pemohon_nama}</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
            {STATUS_LABELS[item.status] || item.status}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Jenis Layanan</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{JENIS_PENGAJUAN_LABELS[item.jenis_pengajuan] || item.jenis_pengajuan}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Kategori BMN</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Satuan Kerja</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">[{item.satuan_kerja_kode}] {item.nama_satker}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Pemohon</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.pemohon_nama}</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Periode / Nomor SK</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {item.jenis_pengajuan === 'penghapusan'
                ? item.nomor_sk_penghapusan || '-'
                : `${formatDateIndo(item.tanggal_mulai)} s.d. ${formatDateIndo(item.tanggal_selesai)}`}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Spesifikasi / Merk</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.merk_tipe || '-'}</span>
          </div>

          <div className="col-span-2 sm:col-span-3 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Keperluan & Alasan</span>
            <p className="text-gray-700 dark:text-gray-300 mt-0.5 whitespace-pre-wrap">{item.keperluan}</p>
          </div>

          {item.catatan_admin && (
            <div className="col-span-2 sm:col-span-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-2.5 rounded-xl">
              <span className="text-amber-800 dark:text-amber-300 block font-semibold">Catatan Administrator</span>
              <p className="text-amber-900 dark:text-amber-200 mt-0.5">{item.catatan_admin}</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            {item.file_lampiran_url && (
              <a href={item.file_lampiran_url} target="_blank" rel="noreferrer" className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1.5">
                <Download size={13} /><span>Lampiran Permohonan</span>
              </a>
            )}
            {(item.status === 'disetujui' || item.status === 'selesai') && (
              <Button variant="primary" size="sm" onClick={onDownloadPdf} className="flex items-center gap-1.5 text-xs">
                <FileCheck2 size={14} />
                <span>{item.jenis_pengajuan === 'penghapusan' ? 'Cetak BA Pemusnahan (PDF)' : 'Cetak BAST Resmi (PDF)'}</span>
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
};