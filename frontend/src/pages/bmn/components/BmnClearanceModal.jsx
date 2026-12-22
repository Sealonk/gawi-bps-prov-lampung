import React, { useState, useEffect } from 'react';
import { Search, ShieldCheck, AlertTriangle, Check, RefreshCw, HelpCircle, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { checkBmnClearance } from '../../../services/bmnService';
import { showAlert } from '../../../lib/sweetalert';

const KONDISI_BADGE_MAP = {
  Baik: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Rusak Ringan': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  'Rusak Berat': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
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

const formatDateIndo = (dateStr) => {
  if (!dateStr) return 'Fleksibel';
  const raw = String(dateStr);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    const utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return utcNoon.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    });
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime())
    ? raw
    : d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
      });
};

const BmnClearanceModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [lastQuery, setLastQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setLastQuery('');
      setErrorMsg('');
      setResult(null);
      setLoading(false);
    }
  }, [isOpen]);

  const handleCheck = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      const msg = 'Masukkan NIP atau Nama pegawai terlebih dahulu.';
      setErrorMsg(msg);
      showAlert.error(msg);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await checkBmnClearance({ nip: trimmed });
      const payload =
        res?.data && 'is_clear' in res.data
          ? res.data
          : res?.data?.data && 'is_clear' in res.data.data
          ? res.data.data
          : res?.data || null;
      setResult(payload);
      setLastQuery(trimmed);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Gagal memeriksa data tanggungan BMN pegawai.';
      setErrorMsg(msg);
      showAlert.error(msg);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setLastQuery('');
    setErrorMsg('');
    setResult(null);
  };

  const todayWib = getTodayWibDate();
  const pegawai = result?.pegawai || null;
  const pegawaiSatkerLabel = pegawai?.satuan_kerja?.nama
    ? `[${pegawai.satuan_kerja_kode || pegawai.satuan_kerja.kode}] ${pegawai.satuan_kerja.nama}`
    : pegawai?.satuan_kerja_kode || '-';
  const isUnmatchedAndEmpty = Boolean(result && result.is_clear && !pegawai);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Asset Clearance — Cek Bebas Tanggungan BMN Pegawai"
      size="lg"
    >
      <div className="space-y-4">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Periksa tanggungan aset BMN pegawai sebelum mutasi antar-satker, tugas belajar, atau purna bakti/pensiun.
        </p>

        <form onSubmit={handleCheck} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
            <input
              type="text"
              placeholder="Masukkan NIP Baru (18 digit) atau Nama Pegawai..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                title="Bersihkan pencarian"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <Button
            variant="primary"
            type="submit"
            disabled={loading}
            className="px-5 rounded-xl flex items-center gap-2 shrink-0"
          >
            {loading && <RefreshCw size={14} className="animate-spin" />}
            <span>Cek Status</span>
          </Button>
        </form>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white break-words">
                  {pegawai?.nama_lengkap || lastQuery || query}
                </h4>
                <p className="text-xs text-gray-500 font-mono mt-0.5">
                  NIP: {pegawai?.nip_baru || '-'} • Satker: {pegawaiSatkerLabel}
                </p>
              </div>

              {isUnmatchedAndEmpty ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200 shrink-0">
                  <HelpCircle size={16} />
                  <span>PEGAWAI TIDAK DITEMUKAN</span>
                </span>
              ) : result.is_clear ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">
                  <ShieldCheck size={16} />
                  <span>BEBAS TANGGUNGAN BMN</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 shrink-0">
                  <AlertTriangle size={16} />
                  <span>MEMILIKI TANGGUNGAN ({result.total_tanggungan} ASET)</span>
                </span>
              )}
            </div>

            {isUnmatchedAndEmpty ? (
              <div className="p-5 text-center rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40">
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Data tidak ditemukan pada Master Pegawai
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                  Tidak ada catatan tanggungan BMN untuk kata kunci &ldquo;{lastQuery}&rdquo;. Pastikan penulisan NIP 18 digit atau nama lengkap sudah benar sebelum menerbitkan surat bebas tanggungan.
                </p>
              </div>
            ) : result.is_clear ? (
              <div className="p-6 text-center rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                <div className="size-12 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 mx-auto flex items-center justify-center mb-2">
                  <Check size={24} />
                </div>
                <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  Aset Nihil / Bersih
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                  Pegawai tidak memiliki pinjaman aktif maupun tanggungan BMN tetap. Layak diterbitkan surat bebas tanggungan aset.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {result.barang_tetap?.length > 0 && (
                  <div className="space-y-1.5">
                    <h5 className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      Tanggungan BMN Pemegang Tetap ({result.barang_tetap.length})
                    </h5>
                    <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700/60 font-semibold">
                          <tr>
                            <th className="p-2.5">Nama Barang & Kode</th>
                            <th className="p-2.5">NUP</th>
                            <th className="p-2.5">Kondisi</th>
                            <th className="p-2.5">Satker / Lokasi</th>
                            <th className="p-2.5">No BAST</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {result.barang_tetap.map((b) => {
                            const badgeCls =
                              KONDISI_BADGE_MAP[b.kondisi] ||
                              'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
                            const satkerText = b.satuan_kerja?.nama
                              ? `[${b.satuan_kerja_kode}] ${b.satuan_kerja.nama}`
                              : b.satuan_kerja_kode || '-';
                            return (
                              <tr key={b.id}>
                                <td className="p-2.5">
                                  <div className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</div>
                                  <div className="text-[11px] font-mono text-gray-500">{b.kode_barang}</div>
                                </td>
                                <td className="p-2.5 font-mono">{b.nup}</td>
                                <td className="p-2.5">
                                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${badgeCls}`}>
                                    {b.kondisi || '-'}
                                  </span>
                                </td>
                                <td className="p-2.5">
                                  <div className="text-gray-700 dark:text-gray-300">{satkerText}</div>
                                  {b.lokasi_ruangan && (
                                    <div className="text-[11px] text-gray-500">{b.lokasi_ruangan}</div>
                                  )}
                                </td>
                                <td className="p-2.5 font-mono">{b.bast_nomor || '-'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {result.peminjaman_aktif?.length > 0 && (
                  <div className="space-y-1.5">
                    <h5 className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      Peminjaman Aktif Belum Dikembalikan ({result.peminjaman_aktif.length})
                    </h5>
                    <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700/60 font-semibold">
                          <tr>
                            <th className="p-2.5">No Pengajuan</th>
                            <th className="p-2.5">Barang Dipinjam</th>
                            <th className="p-2.5">Satker</th>
                            <th className="p-2.5">Batas Kembali</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {result.peminjaman_aktif.map((p) => {
                            const isOverdue =
                              p.tanggal_selesai &&
                              String(p.tanggal_selesai).slice(0, 10) < todayWib;
                            const satkerText = p.satuan_kerja?.nama
                              ? `[${p.satuan_kerja_kode}] ${p.satuan_kerja.nama}`
                              : p.satuan_kerja_kode || '-';
                            return (
                              <tr key={p.id}>
                                <td className="p-2.5 font-mono text-primary">{p.nomor_pengajuan}</td>
                                <td className="p-2.5">
                                  <div className="font-medium text-gray-900 dark:text-white">{p.nama_barang}</div>
                                  {p.tanggal_mulai && (
                                    <div className="text-[11px] text-gray-500">
                                      Mulai: {formatDateIndo(p.tanggal_mulai)}
                                    </div>
                                  )}
                                </td>
                                <td className="p-2.5 text-gray-700 dark:text-gray-300">{satkerText}</td>
                                <td className="p-2.5 whitespace-nowrap">
                                  <span
                                    className={
                                      isOverdue
                                        ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                        : 'text-amber-600 dark:text-amber-400'
                                    }
                                  >
                                    {formatDateIndo(p.tanggal_selesai)}
                                    {isOverdue ? ' (Terlambat)' : ''}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default BmnClearanceModal;