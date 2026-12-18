import React, { useState, useEffect } from 'react';
import { Search, ShieldCheck, AlertTriangle, Check } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { checkBmnClearance } from '../../../services/bmnService';
import { showAlert } from '../../../lib/sweetalert';

const formatDateIndo = (dateStr) => {
  if (!dateStr) return 'Fleksibel';
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const BmnClearanceModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResult(null);
    }
  }, [isOpen]);

  const handleCheck = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      showAlert.error('Masukkan NIP atau Nama pegawai terlebih dahulu');
      return;
    }
    setLoading(true);
    try {
      const res = await checkBmnClearance({ nip: query.trim() });
      setResult(res.data);
    } catch (err) {
      showAlert.error(err?.response?.data?.message || 'Data pegawai tidak ditemukan');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Asset Clearance — Cek Bebas Tanggungan BMN Pegawai" size="lg">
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
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
          </div>
          <Button variant="primary" type="submit" loading={loading} className="px-5 rounded-xl">Cek Status</Button>
        </form>

        {result && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">{result.pegawai?.nama_lengkap || query}</h4>
                <p className="text-xs text-gray-500 font-mono mt-0.5">
                  NIP: {result.pegawai?.nip_baru || '-'} • Satker: {result.pegawai?.satuan_kerja?.nama || result.pegawai?.satuan_kerja_kode || '-'}
                </p>
              </div>
              {result.is_clear ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck size={16} />BEBAS TANGGUNGAN BMN
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <AlertTriangle size={16} />MEMILIKI TANGGUNGAN ({result.total_tanggungan} ASET)
                </span>
              )}
            </div>

            {result.is_clear ? (
              <div className="p-6 text-center rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                <div className="size-12 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 mx-auto flex items-center justify-center mb-2">
                  <Check size={24} />
                </div>
                <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">Aset Nihil / Bersih</p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                  Pegawai tidak memiliki pinjaman aktif maupun tanggungan BMN tetap. Layak diterbitkan surat bebas tanggungan aset.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {result.barang_tetap?.length > 0 && (
                  <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-100 dark:bg-gray-700/60 font-semibold">
                        <tr><th className="p-2.5">BMN Pemegang Tetap</th><th className="p-2.5">NUP</th><th className="p-2.5">Kondisi</th><th className="p-2.5">No BAST</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {result.barang_tetap.map((b) => (
                          <tr key={b.id}><td className="p-2.5 font-medium">{b.nama_barang}</td><td className="p-2.5 font-mono">{b.nup}</td><td className="p-2.5">{b.kondisi}</td><td className="p-2.5 font-mono">{b.bast_nomor || '-'}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {result.peminjaman_aktif?.length > 0 && (
                  <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-100 dark:bg-gray-700/60 font-semibold">
                        <tr><th className="p-2.5">No Pengajuan</th><th className="p-2.5">Barang Dipinjam</th><th className="p-2.5">Batas Kembali</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {result.peminjaman_aktif.map((p) => (
                          <tr key={p.id}><td className="p-2.5 font-mono text-primary">{p.nomor_pengajuan}</td><td className="p-2.5">{p.nama_barang}</td><td className="p-2.5 text-amber-600">{formatDateIndo(p.tanggal_selesai)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" size="sm" onClick={onClose}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
};

export default BmnClearanceModal;