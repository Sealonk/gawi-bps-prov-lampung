import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';

const BmnTrackingModal = ({ isOpen, onClose, item, isSubmitting, onSubmit }) => {
  const [form, setForm] = useState({
    jenis_aktivitas: 'stock_opname',
    kondisi_baru: 'Baik',
    pemegang_baru: '',
    lokasi_baru: '',
    tanggal_tracking: new Date().toISOString().slice(0, 10),
    keterangan: '',
  });
  const [fotoFile, setFotoFile] = useState(null);

  useEffect(() => {
    if (!isOpen || !item) return;
    setForm({
      jenis_aktivitas: 'stock_opname',
      kondisi_baru: item.kondisi || 'Baik',
      pemegang_baru: item.nama_pemegang || item.nama_pengguna || '',
      lokasi_baru: item.lokasi_ruangan || '',
      tanggal_tracking: new Date().toISOString().slice(0, 10),
      keterangan: '',
    });
    setFotoFile(null);
  }, [isOpen, item]);

  if (!item) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form, fotoFile);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Catat Tracking Kondisi & Mutasi Fisik BMN" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-xs">
          <p className="font-bold text-gray-900 dark:text-white">{item.nama_barang}</p>
          <p className="font-mono text-gray-500 mt-0.5">Kode: {item.kode_barang} | NUP: {item.nup}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Jenis Pencatatan *</label>
            <Select value={form.jenis_aktivitas} onChange={(e) => setForm({ ...form, jenis_aktivitas: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="stock_opname">Stock Opname / Cek Fisik</option>
              <option value="mutasi_pemegang">Mutasi / Serah Terima Pemegang</option>
              <option value="mutasi_ruangan">Perpindahan Lokasi / Ruangan</option>
              <option value="pemeliharaan">Update Pasca Pemeliharaan</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Kondisi Fisik Terkini *</label>
            <Select value={form.kondisi_baru} onChange={(e) => setForm({ ...form, kondisi_baru: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Pemegang / Penanggung Jawab</label>
            <input type="text" value={form.pemegang_baru} onChange={(e) => setForm({ ...form, pemegang_baru: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Lokasi / Ruangan Baru</label>
            <input type="text" placeholder="Contoh: Ruang Subbag Umum" value={form.lokasi_baru} onChange={(e) => setForm({ ...form, lokasi_baru: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal Pemeriksaan / Mutasi *</label>
            <input type="date" value={form.tanggal_tracking} onChange={(e) => setForm({ ...form, tanggal_tracking: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Keterangan / Catatan Pemeriksaan *</label>
            <textarea rows={3} placeholder="Contoh: Kelengkapan adaptor & tas lengkap, layar dan baterai normal..." value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Foto Bukti Kondisi Fisik (Opsional)</label>
            <input type="file" accept=".jpg,.jpeg,.png" onChange={(e) => setFotoFile(e.target.files?.[0] || null)} className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary" />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="flex items-center gap-2">
            {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
            <span>Simpan Riwayat</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BmnTrackingModal;