import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, FileCheck2, Download, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { JENIS_PENGAJUAN_LABELS, STATUS_LABELS } from '../BmnPengajuan';

const MAX_BAST_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (sesuai backend max:10240)

const STATUS_BADGE_MAP = {
  draf: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
  menunggu_persetujuan: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  disetujui: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  ditolak: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  selesai: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
};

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

const getTodayWibDate = () => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

export const BmnPengajuanApprovalModal = ({
  isOpen,
  onClose,
  item,
  action,
  isSubmitting = false,
  onSubmit,
}) => {
  const fileInputRef = useRef(null);
  const [approvalData, setApprovalData] = useState({
    catatan_admin: '',
    bast_nomor: '',
    nomor_sk_penghapusan: '',
    tanggal_penghapusan: '',
  });
  const [bastFile, setBastFile] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen || !item) return;
    setApprovalData({
      catatan_admin: '',
      bast_nomor: item.bast_nomor || '',
      nomor_sk_penghapusan: item.nomor_sk_penghapusan || '',
      tanggal_penghapusan: item.tanggal_penghapusan
        ? String(item.tanggal_penghapusan).slice(0, 10)
        : item.jenis_pengajuan === 'penghapusan'
        ? getTodayWibDate()
        : '',
    });
    setBastFile(null);
    setLocalError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [isOpen, item]);

  if (!item) return null;

  const isPemusnahan = item.jenis_pengajuan === 'penghapusan';

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLocalError('');

    if (!file) {
      setBastFile(null);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      setLocalError('Format berkas harus PDF, JPG, JPEG, atau PNG.');
      setBastFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_BAST_SIZE_BYTES) {
      setLocalError('Ukuran berkas maksimal 10 MB.');
      setBastFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setBastFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const trimmedCatatan = approvalData.catatan_admin.trim();
    if (action === 'reject' && !trimmedCatatan) {
      setLocalError('Alasan penolakan wajib diisi.');
      return;
    }

    const trimmedNomorSk = approvalData.nomor_sk_penghapusan.trim();
    const trimmedBastNomor = approvalData.bast_nomor.trim();

    onSubmit(
      {
        catatan_admin: trimmedCatatan,
        bast_nomor: trimmedBastNomor || (isPemusnahan ? trimmedNomorSk : ''),
        nomor_sk_penghapusan: isPemusnahan ? trimmedNomorSk : '',
        tanggal_penghapusan: isPemusnahan ? approvalData.tanggal_penghapusan : '',
      },
      bastFile
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={action === 'approve' ? 'Persetujuan Pengajuan BMN' : 'Penolakan Pengajuan BMN'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-gray-600 dark:text-gray-400">
          {action === 'approve'
            ? `Anda akan menyetujui permohonan ${item.nomor_pengajuan} (${item.nama_barang}).`
            : `Masukkan alasan penolakan permohonan ${item.nomor_pengajuan}.`}
        </p>

        {localError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {localError}
          </div>
        )}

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
            {isPemusnahan && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Nomor SK Penghapusan (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: SK-HAPUS/1800/2026/001"
                    value={approvalData.nomor_sk_penghapusan}
                    onChange={(e) =>
                      setApprovalData({ ...approvalData, nomor_sk_penghapusan: e.target.value })
                    }
                    maxLength={150}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Tanggal Penghapusan (Opsional)
                  </label>
                  <input
                    type="date"
                    value={approvalData.tanggal_penghapusan}
                    onChange={(e) =>
                      setApprovalData({ ...approvalData, tanggal_penghapusan: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isPemusnahan ? 'Nomor Berita Acara Pemusnahan / Penghapusan' : 'Nomor BAST (Serah Terima)'}
              </label>
              <input
                type="text"
                placeholder={isPemusnahan ? 'Contoh: BA-PEMUSNAHAN/1800/2026/004' : 'Contoh: BAST-BMN/1800/2026/020'}
                value={approvalData.bast_nomor}
                onChange={(e) => setApprovalData({ ...approvalData, bast_nomor: e.target.value })}
                maxLength={150}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isPemusnahan
                  ? 'Unggah Berita Acara Pemusnahan (PDF / JPG / PNG, maks. 10 MB)'
                  : 'Unggah Berkas BAST Bertanda Tangan (PDF / JPG / PNG, maks. 10 MB)'}
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary"
              />
              {bastFile && (
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 rounded-lg">
                  <span className="truncate">
                    {bastFile.name} ({(bastFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBastFile(null);
                      setLocalError('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="text-rose-500 hover:text-rose-600 shrink-0"
                    title="Hapus file terpilih"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            variant={action === 'approve' ? 'primary' : 'danger'}
            size="sm"
            disabled={isSubmitting}
            className="flex items-center gap-2"
          >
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

  const isPemusnahan = item.jenis_pengajuan === 'penghapusan';
  const statusClass = STATUS_BADGE_MAP[item.status] || 'bg-primary/10 text-primary';
  const bastUrl = item.bast_url || item.bast_file_url || null;
  const lampiranUrl = item.file_lampiran_url || null;
  const satkerNama = item.nama_satker || item.satuan_kerja?.nama || '';

  let jumlahDaftarAset = 0;
  if (Array.isArray(item.daftar_barang_ids)) {
    jumlahDaftarAset = item.daftar_barang_ids.length;
  } else if (typeof item.daftar_barang_ids === 'string') {
    try {
      const parsed = JSON.parse(item.daftar_barang_ids);
      if (Array.isArray(parsed)) jumlahDaftarAset = parsed.length;
    } catch {
      jumlahDaftarAset = 0;
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Pengajuan BMN" size="lg">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3 border-gray-100 dark:border-gray-800">
          <div className="min-w-0">
            <span className="font-mono text-sm font-bold text-primary">{item.nomor_pengajuan}</span>
            <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5 break-words">
              {item.nama_barang}
            </h3>
            <p className="text-xs text-gray-500">
              Diajukan pada {formatDateIndo(item.created_at)} oleh {item.pemohon_nama || '-'}
            </p>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${statusClass}`}>
            {STATUS_LABELS?.[item.status] || item.status}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Jenis Layanan</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {JENIS_PENGAJUAN_LABELS?.[item.jenis_pengajuan] || item.jenis_pengajuan}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Kategori BMN</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {item.kategori === 'tik' ? 'Khusus TIK' : 'Non-TIK'}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Satuan Kerja</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              [{item.satuan_kerja_kode}]{satkerNama ? ` ${satkerNama}` : ''}
            </span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Pemohon</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 block">
              {item.pemohon_nama || '-'}
            </span>
            {item.pemohon_nip_baru && (
              <span className="text-[11px] font-mono text-gray-500">NIP. {item.pemohon_nip_baru}</span>
            )}
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">
              {isPemusnahan ? 'Nomor SK / Tgl Penghapusan' : 'Periode Pemakaian'}
            </span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 block">
              {isPemusnahan
                ? item.nomor_sk_penghapusan || '-'
                : `${formatDateIndo(item.tanggal_mulai)} s.d. ${formatDateIndo(item.tanggal_selesai)}`}
            </span>
            {isPemusnahan && item.tanggal_penghapusan && (
              <span className="text-[11px] text-gray-500">{formatDateIndo(item.tanggal_penghapusan)}</span>
            )}
          </div>
          <div className="bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Spesifikasi / Merk</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{item.merk_tipe || '-'}</span>
          </div>

          {(item.barang || jumlahDaftarAset > 0) && (
            <div className="col-span-2 sm:col-span-3 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
              <span className="text-gray-400 block font-medium">Aset BMN Terkait</span>
              {item.barang ? (
                <p className="text-gray-800 dark:text-gray-200 font-semibold mt-0.5">
                  {item.barang.nama_barang} —{' '}
                  <span className="font-mono font-normal text-gray-500">
                    Kode: {item.barang.kode_barang} | NUP: {item.barang.nup} | Kondisi: {item.barang.kondisi || '-'}
                  </span>
                </p>
              ) : (
                <p className="text-gray-700 dark:text-gray-300 mt-0.5">
                  {jumlahDaftarAset} unit aset terdaftar dalam daftar pengajuan.
                </p>
              )}
              {item.barang && jumlahDaftarAset > 1 && (
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Total dalam daftar pengajuan: {jumlahDaftarAset} unit aset.
                </p>
              )}
            </div>
          )}

          {item.bast_nomor && (
            <div className="col-span-2 sm:col-span-3 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
              <span className="text-gray-400 block font-medium">
                {isPemusnahan ? 'Nomor BA Pemusnahan' : 'Nomor BAST'}
              </span>
              <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                {item.bast_nomor}
              </span>
            </div>
          )}

          <div className="col-span-2 sm:col-span-3 bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">
            <span className="text-gray-400 block font-medium">Keperluan & Alasan</span>
            <p className="text-gray-700 dark:text-gray-300 mt-0.5 whitespace-pre-wrap">
              {item.keperluan || '-'}
            </p>
          </div>

          {(item.catatan_admin || item.disetujui_oleh) && (
            <div className="col-span-2 sm:col-span-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-2.5 rounded-xl space-y-1">
              <span className="text-amber-800 dark:text-amber-300 block font-semibold">
                Catatan Administrator
              </span>
              {item.catatan_admin && (
                <p className="text-amber-900 dark:text-amber-200 whitespace-pre-wrap">{item.catatan_admin}</p>
              )}
              {item.disetujui_oleh && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Diproses oleh: {item.disetujui_oleh}
                  {item.disetujui_pada ? ` (${formatDateIndo(item.disetujui_pada)})` : ''}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <div className="flex flex-wrap items-center gap-2">
            {lampiranUrl && (
              <a
                href={lampiranUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1.5"
              >
                <Download size={13} />
                <span>Lampiran Permohonan</span>
              </a>
            )}
            {bastUrl && (
              <a
                href={bastUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1.5"
              >
                <Download size={13} />
                <span>{isPemusnahan ? 'Arsip BA Pemusnahan' : 'Arsip BAST'}</span>
              </a>
            )}
            {(item.status === 'disetujui' || item.status === 'selesai') && onDownloadPdf && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onDownloadPdf(item)}
                className="flex items-center gap-1.5 text-xs"
              >
                <FileCheck2 size={14} />
                <span>
                  {isPemusnahan ? 'Cetak BA Pemusnahan (PDF)' : 'Cetak BAST Resmi (PDF)'}
                </span>
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};