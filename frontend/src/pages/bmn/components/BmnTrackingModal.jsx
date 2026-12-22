import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';

const MAX_FOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (sesuai backend max:5120)

const STATUS_PENGGUNAAN_SUGGESTIONS = [
  'Digunakan Sendiri untuk Operasional',
  'Dipinjamkan / Digunakan Lapangan',
  'Tersedia di Satker',
  'Dalam Pemeliharaan / Perbaikan',
  'Dihentikan Penggunaannya / Usulan Penghapusan',
];

const getTodayWibDate = () => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
};

const BmnTrackingModal = ({
  isOpen,
  onClose,
  item,
  isSubmitting = false,
  onSubmit,
  defaultMetode = 'manual',
  errors = {},
}) => {
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    jenis_aktivitas: 'kondisi_berkala',
    kondisi: 'Baik',
    status_penggunaan: 'Digunakan Sendiri untuk Operasional',
    pegawai_nip_baru: '',
    nama_pengguna: '',
    lokasi_ruangan: '',
    tanggal_pencatatan: getTodayWibDate(),
    metode_pencatatan: defaultMetode || 'manual',
    catatan: '',
  });
  const [fotoFile, setFotoFile] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen || !item) return;
    setForm({
      jenis_aktivitas: 'kondisi_berkala',
      kondisi: item.kondisi || 'Baik',
      status_penggunaan: item.status_penggunaan || 'Digunakan Sendiri untuk Operasional',
      pegawai_nip_baru: item.pegawai_nip_baru || '',
      nama_pengguna: item.nama_pengguna || item.nama_pemegang || '',
      lokasi_ruangan: item.lokasi_ruangan || '',
      tanggal_pencatatan: getTodayWibDate(),
      metode_pencatatan: defaultMetode || 'manual',
      catatan: '',
    });
    setFotoFile(null);
    setLocalError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [isOpen, item, defaultMetode]);

  if (!item) return null;

  const isMutasi = form.jenis_aktivitas === 'mutasi_pemegang';
  const originalPemegang = item.nama_pengguna || item.nama_pemegang || '';
  const pemegangChanged =
    isMutasi &&
    form.nama_pengguna.trim() !== originalPemegang.trim() &&
    Boolean(item.pegawai_nip_baru) &&
    form.pegawai_nip_baru.trim() === String(item.pegawai_nip_baru).trim();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLocalError('');

    if (!file) {
      setFotoFile(null);
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!allowedTypes.includes(file.type) && !['jpg', 'jpeg', 'png'].includes(ext)) {
      setLocalError('Format foto bukti harus JPG, JPEG, atau PNG.');
      setFotoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_FOTO_SIZE_BYTES) {
      setLocalError('Ukuran foto bukti kondisi maksimal 5 MB.');
      setFotoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setFotoFile(file);
  };

  const handleClearFile = () => {
    setFotoFile(null);
    setLocalError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    if (!form.catatan.trim()) {
      setLocalError('Keterangan / catatan pemeriksaan wajib diisi.');
      return;
    }

    const payload = {
      jenis_aktivitas: form.jenis_aktivitas,
      kondisi: form.kondisi,
      status_penggunaan: form.status_penggunaan.trim(),
      pegawai_nip_baru: form.pegawai_nip_baru.trim(),
      nama_pengguna: form.nama_pengguna.trim(),
      lokasi_ruangan: form.lokasi_ruangan.trim(),
      tanggal_pencatatan: form.tanggal_pencatatan,
      metode_pencatatan: form.metode_pencatatan || defaultMetode || 'manual',
      catatan: form.catatan.trim(),
    };

    onSubmit(payload, fotoFile);
  };

  const getFieldError = (field) => {
    const err = errors?.[field];
    if (!err) return null;
    return Array.isArray(err) ? err[0] : String(err);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Catat Tracking Kondisi & Mutasi Fisik BMN" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-xs space-y-1">
          <p className="font-bold text-gray-900 dark:text-white">{item.nama_barang}</p>
          <p className="font-mono text-gray-500">
            Kode: {item.kode_barang} | NUP: {item.nup}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Saat ini: <strong>{item.kondisi || '-'}</strong> | Pemegang: <strong>{originalPemegang || '-'}</strong> | Lokasi: <strong>{item.lokasi_ruangan || '-'}</strong>
          </p>
        </div>

        {localError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {localError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Jenis Pencatatan *
            </label>
            <Select
              value={form.jenis_aktivitas}
              onChange={(e) => setForm({ ...form, jenis_aktivitas: e.target.value })}
              className="w-full text-sm rounded-xl"
            >
              <option value="kondisi_berkala">Cek Fisik / Stock Opname</option>
              <option value="mutasi_pemegang">Mutasi Pemegang / Lokasi</option>
              <option value="pemeliharaan">Update Pasca Pemeliharaan</option>
            </Select>
            {getFieldError('jenis_aktivitas') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('jenis_aktivitas')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Kondisi Fisik Terkini *
            </label>
            <Select
              value={form.kondisi}
              onChange={(e) => setForm({ ...form, kondisi: e.target.value })}
              className="w-full text-sm rounded-xl"
            >
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </Select>
            {getFieldError('kondisi') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('kondisi')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Pemegang / Penanggung Jawab
            </label>
            <input
              type="text"
              placeholder="Nama pegawai pemegang"
              value={form.nama_pengguna}
              onChange={(e) => setForm({ ...form, nama_pengguna: e.target.value })}
              maxLength={150}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('nama_pengguna') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nama_pengguna')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Lokasi / Ruangan Baru
            </label>
            <input
              type="text"
              placeholder="Contoh: Ruang Subbag Umum"
              value={form.lokasi_ruangan}
              onChange={(e) => setForm({ ...form, lokasi_ruangan: e.target.value })}
              maxLength={150}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('lokasi_ruangan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('lokasi_ruangan')}</p>
            )}
          </div>

          {isMutasi && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                NIP Baru Pemegang (Opsional)
              </label>
              <input
                type="text"
                placeholder="Kosongkan jika tidak mengubah / belum terdata di master pegawai"
                value={form.pegawai_nip_baru}
                onChange={(e) => setForm({ ...form, pegawai_nip_baru: e.target.value })}
                maxLength={30}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              />
              {pemegangChanged && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                  Nama pemegang berubah—pastikan NIP diperbarui atau dikosongkan agar tidak merujuk ke pemegang lama.
                </p>
              )}
              {getFieldError('pegawai_nip_baru') && (
                <p className="text-[11px] text-rose-600 mt-1">{getFieldError('pegawai_nip_baru')}</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Status Penggunaan
            </label>
            <input
              type="text"
              list="bmn-status-penggunaan-list"
              placeholder="Contoh: Digunakan Sendiri untuk Operasional"
              value={form.status_penggunaan}
              onChange={(e) => setForm({ ...form, status_penggunaan: e.target.value })}
              maxLength={100}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            <datalist id="bmn-status-penggunaan-list">
              {STATUS_PENGGUNAAN_SUGGESTIONS.map((opt) => (
                <option key={opt} value={opt} />
              ))}
            </datalist>
            {getFieldError('status_penggunaan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('status_penggunaan')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Tanggal Pemeriksaan / Mutasi *
            </label>
            <input
              type="date"
              value={form.tanggal_pencatatan}
              onChange={(e) => setForm({ ...form, tanggal_pencatatan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('tanggal_pencatatan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tanggal_pencatatan')}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Keterangan / Catatan Pemeriksaan *
            </label>
            <textarea
              rows={3}
              placeholder="Contoh: Kelengkapan adaptor & tas lengkap, layar dan baterai normal..."
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('catatan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('catatan')}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Foto Bukti Kondisi Fisik (Opsional, JPG/PNG maks. 5 MB)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={handleFileChange}
              className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary"
            />
            {fotoFile && (
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 rounded-lg">
                <span className="truncate">
                  {fotoFile.name} ({(fotoFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
                <button
                  type="button"
                  onClick={handleClearFile}
                  className="text-rose-500 hover:text-rose-600 shrink-0"
                  title="Hapus file terpilih"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            {getFieldError('foto_bukti') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('foto_bukti')}</p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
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