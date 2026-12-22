import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, X, ExternalLink } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import { INITIAL_BARANG_FORM } from '../../../hooks/useBmnMonitoring';

const MAX_BAST_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (sesuai backend max:10240)
const MAX_FOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (sesuai backend max:5120)

const JENIS_OPTIONS_TIK = [
  { value: 'Laptop', label: 'Laptop' },
  { value: 'Note Book', label: 'Note Book' },
  { value: 'External', label: 'External (HDD / SSD)' },
  { value: 'PC Workstation', label: 'PC Workstation' },
  { value: 'Server', label: 'Server' },
  { value: 'Lainnya', label: 'Lainnya' },
];

const JENIS_OPTIONS_NON_TIK = [
  { value: 'Camera', label: 'Camera' },
  { value: 'Video Conference', label: 'Video Conference' },
  { value: 'Audio System', label: 'Audio System' },
  { value: 'Lainnya', label: 'Lainnya' },
];

const STATUS_PENGGUNAAN_SUGGESTIONS = [
  'Digunakan Sendiri untuk Operasional',
  'Tersedia / Siap Pakai',
  'Sedang Dipinjam',
  'Dalam Proses Pemeliharaan / Perbaikan',
  'Dihentikan Penggunaannya / Usulan Penghapusan',
];

const toDateInput = (val) => (val ? String(val).slice(0, 10) : '');

const BmnBarangFormModal = ({
  isOpen,
  onClose,
  editingItem,
  defaultKategori,
  defaultSatker,
  satuanKerjaList = [],
  isSubmitting = false,
  errors = {},
  onSubmit,
}) => {
  const bastInputRef = useRef(null);
  const fotoInputRef = useRef(null);

  const [formData, setFormData] = useState({
    ...INITIAL_BARANG_FORM,
    pegawai_nip_baru: '',
  });
  const [bastFile, setBastFile] = useState(null);
  const [fotoBarangFile, setFotoBarangFile] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (editingItem) {
      setFormData({
        ...INITIAL_BARANG_FORM,
        kategori: editingItem.kategori || 'tik',
        jenis_bmn: editingItem.jenis_bmn || '',
        satuan_kerja_kode: editingItem.satuan_kerja_kode || '',
        kode_barang: editingItem.kode_barang || '',
        nup: editingItem.nup || '',
        nama_barang: editingItem.nama_barang || '',
        merk: editingItem.merk || '',
        tipe: editingItem.tipe || '',
        kondisi: editingItem.kondisi || 'Baik',
        tanggal_perolehan: toDateInput(editingItem.tanggal_perolehan),
        nilai_perolehan:
          editingItem.nilai_perolehan !== null && editingItem.nilai_perolehan !== undefined
            ? String(editingItem.nilai_perolehan)
            : '',
        status_penggunaan: editingItem.status_penggunaan || '',
        no_psp: editingItem.no_psp || '',
        tanggal_psp: toDateInput(editingItem.tanggal_psp),
        nama_pengguna: editingItem.nama_pengguna || editingItem.nama_pemegang || '',
        pegawai_nip_baru: editingItem.pegawai_nip_baru || '',
        lokasi_ruangan: editingItem.lokasi_ruangan || '',
        bast_nomor: editingItem.bast_nomor || '',
        bast_tanggal: toDateInput(editingItem.bast_tanggal),
        catatan: editingItem.catatan || '',
      });
    } else {
      const kat = defaultKategori || 'tik';
      const fallbackSatker =
        defaultSatker || (satuanKerjaList.length === 1 ? satuanKerjaList[0].kode : '1800');
      setFormData({
        ...INITIAL_BARANG_FORM,
        kategori: kat,
        jenis_bmn: kat === 'non_tik' ? 'Camera' : 'Laptop',
        satuan_kerja_kode: fallbackSatker,
        pegawai_nip_baru: '',
      });
    }

    setBastFile(null);
    setFotoBarangFile(null);
    setLocalError('');
    if (bastInputRef.current) bastInputRef.current.value = '';
    if (fotoInputRef.current) fotoInputRef.current.value = '';
  }, [isOpen, editingItem, defaultKategori, defaultSatker, satuanKerjaList]);

  const getFieldError = (field) => {
    const err = errors?.[field];
    if (!err) return null;
    return Array.isArray(err) ? err[0] : String(err);
  };

  const baseJenisOptions =
    formData.kategori === 'tik' ? JENIS_OPTIONS_TIK : JENIS_OPTIONS_NON_TIK;
  const jenisOptions =
    formData.jenis_bmn && !baseJenisOptions.some((o) => o.value === formData.jenis_bmn)
      ? [{ value: formData.jenis_bmn, label: `${formData.jenis_bmn} (Eksisting)` }, ...baseJenisOptions]
      : baseJenisOptions;

  const originalPemegang = editingItem?.nama_pengguna || editingItem?.nama_pemegang || '';
  const pemegangChangedWithOldNip =
    Boolean(editingItem?.pegawai_nip_baru) &&
    formData.nama_pengguna.trim() !== originalPemegang.trim() &&
    formData.pegawai_nip_baru.trim() === String(editingItem.pegawai_nip_baru).trim();

  const existingBastUrl = editingItem?.bast_url || editingItem?.bast_file_url || null;
  const existingFotoUrl = editingItem?.foto_barang_url || null;
  const showPspFields =
    formData.kategori === 'non_tik' || Boolean(formData.no_psp) || Boolean(formData.tanggal_psp);

  const handleBastChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLocalError('');
    if (!file) {
      setBastFile(null);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      setLocalError('Format berkas BAST harus PDF, JPG, JPEG, atau PNG.');
      setBastFile(null);
      if (bastInputRef.current) bastInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_BAST_SIZE_BYTES) {
      setLocalError('Ukuran berkas BAST maksimal 10 MB.');
      setBastFile(null);
      if (bastInputRef.current) bastInputRef.current.value = '';
      return;
    }

    setBastFile(file);
  };

  const handleFotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLocalError('');
    if (!file) {
      setFotoBarangFile(null);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['jpg', 'jpeg', 'png'].includes(ext)) {
      setLocalError('Format foto barang harus JPG, JPEG, atau PNG.');
      setFotoBarangFile(null);
      if (fotoInputRef.current) fotoInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_FOTO_SIZE_BYTES) {
      setLocalError('Ukuran foto barang maksimal 5 MB.');
      setFotoBarangFile(null);
      if (fotoInputRef.current) fotoInputRef.current.value = '';
      return;
    }

    setFotoBarangFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const payload = {
      ...formData,
      kode_barang: formData.kode_barang.trim(),
      nup: formData.nup.trim(),
      nama_barang: formData.nama_barang.trim(),
      merk: formData.merk.trim(),
      tipe: formData.tipe.trim(),
      status_penggunaan: formData.status_penggunaan.trim(),
      no_psp: formData.no_psp.trim(),
      nama_pengguna: formData.nama_pengguna.trim(),
      pegawai_nip_baru: formData.pegawai_nip_baru.trim(),
      lokasi_ruangan: formData.lokasi_ruangan.trim(),
      bast_nomor: formData.bast_nomor.trim(),
      catatan: formData.catatan.trim(),
    };

    if (!payload.kode_barang || !payload.nup || !payload.nama_barang) {
      setLocalError('Kode barang, NUP, dan Nama barang wajib diisi.');
      return;
    }

    onSubmit(payload, bastFile, fotoBarangFile);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingItem ? 'Edit Data Aset BMN' : 'Tambah Data Aset BMN'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {localError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {localError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Kategori BMN *
            </label>
            <Select
              value={formData.kategori}
              onChange={(e) => {
                const kat = e.target.value;
                setFormData((p) => ({
                  ...p,
                  kategori: kat,
                  jenis_bmn: kat === 'tik' ? 'Laptop' : 'Camera',
                }));
              }}
              className="w-full text-sm rounded-xl"
            >
              <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
              <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
            </Select>
            {getFieldError('kategori') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('kategori')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Jenis BMN *
            </label>
            <Select
              value={formData.jenis_bmn}
              onChange={(e) => setFormData({ ...formData, jenis_bmn: e.target.value })}
              className="w-full text-sm rounded-xl"
            >
              {jenisOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            {getFieldError('jenis_bmn') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('jenis_bmn')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Satuan Kerja
            </label>
            <Select
              value={formData.satuan_kerja_kode}
              onChange={(e) => setFormData({ ...formData, satuan_kerja_kode: e.target.value })}
              className="w-full text-sm rounded-xl"
            >
              <option value="">Pilih Satker</option>
              {satuanKerjaList.map((s) => (
                <option key={s.kode} value={s.kode}>
                  [{s.kode}] {s.nama}
                </option>
              ))}
            </Select>
            {getFieldError('satuan_kerja_kode') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('satuan_kerja_kode')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Kode Barang *
            </label>
            <input
              type="text"
              placeholder="3.10.01.02.001"
              maxLength={50}
              value={formData.kode_barang}
              onChange={(e) => setFormData({ ...formData, kode_barang: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('kode_barang') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('kode_barang')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              NUP *
            </label>
            <input
              type="text"
              placeholder="0001"
              maxLength={20}
              value={formData.nup}
              onChange={(e) => setFormData({ ...formData, nup: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('nup') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nup')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Kondisi Fisik *
            </label>
            <Select
              value={formData.kondisi}
              onChange={(e) => setFormData({ ...formData, kondisi: e.target.value })}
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

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nama Barang *
            </label>
            <input
              type="text"
              placeholder="Laptop Lenovo ThinkPad T14 Gen 4"
              maxLength={255}
              value={formData.nama_barang}
              onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('nama_barang') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nama_barang')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Merk
            </label>
            <input
              type="text"
              placeholder="Lenovo / Sony"
              maxLength={100}
              value={formData.merk}
              onChange={(e) => setFormData({ ...formData, merk: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('merk') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('merk')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Tipe / Spesifikasi
            </label>
            <input
              type="text"
              placeholder="Core i7 / 32GB / 1TB"
              maxLength={150}
              value={formData.tipe}
              onChange={(e) => setFormData({ ...formData, tipe: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('tipe') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tipe')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Tanggal Perolehan
            </label>
            <input
              type="date"
              value={formData.tanggal_perolehan}
              onChange={(e) => setFormData({ ...formData, tanggal_perolehan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('tanggal_perolehan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tanggal_perolehan')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nilai Perolehan (Rp)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={formData.nilai_perolehan}
              onChange={(e) => setFormData({ ...formData, nilai_perolehan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('nilai_perolehan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nilai_perolehan')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {formData.kategori === 'non_tik' ? 'Nama Pengguna' : 'Nama Pemegang'}
            </label>
            <input
              type="text"
              maxLength={150}
              value={formData.nama_pengguna}
              onChange={(e) => setFormData({ ...formData, nama_pengguna: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('nama_pengguna') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nama_pengguna')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              NIP Baru Pemegang (Opsional)
            </label>
            <input
              type="text"
              maxLength={30}
              placeholder="18 digit NIP sesuai master pegawai"
              value={formData.pegawai_nip_baru}
              onChange={(e) => setFormData({ ...formData, pegawai_nip_baru: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {pemegangChangedWithOldNip && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                Nama pemegang berubah—perbarui atau kosongkan NIP agar tidak tetap merujuk ke pemegang lama.
              </p>
            )}
            {getFieldError('pegawai_nip_baru') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('pegawai_nip_baru')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Lokasi / Ruangan Penyimpanan
            </label>
            <input
              type="text"
              maxLength={150}
              placeholder="Contoh: Ruang Fungsi IPDS Lt. 2"
              value={formData.lokasi_ruangan}
              onChange={(e) => setFormData({ ...formData, lokasi_ruangan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('lokasi_ruangan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('lokasi_ruangan')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Status Penggunaan
            </label>
            <input
              type="text"
              list="bmn-form-status-penggunaan-list"
              maxLength={100}
              placeholder="Contoh: Tersedia / Siap Pakai"
              value={formData.status_penggunaan}
              onChange={(e) => setFormData({ ...formData, status_penggunaan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            <datalist id="bmn-form-status-penggunaan-list">
              {STATUS_PENGGUNAAN_SUGGESTIONS.map((opt) => (
                <option key={opt} value={opt} />
              ))}
            </datalist>
            {getFieldError('status_penggunaan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('status_penggunaan')}</p>
            )}
          </div>

          {showPspFields && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  No PSP
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={formData.no_psp}
                  onChange={(e) => setFormData({ ...formData, no_psp: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {getFieldError('no_psp') && (
                  <p className="text-[11px] text-rose-600 mt-1">{getFieldError('no_psp')}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Tanggal PSP
                </label>
                <input
                  type="date"
                  value={formData.tanggal_psp}
                  onChange={(e) => setFormData({ ...formData, tanggal_psp: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {getFieldError('tanggal_psp') && (
                  <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tanggal_psp')}</p>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nomor BAST
            </label>
            <input
              type="text"
              maxLength={150}
              value={formData.bast_nomor}
              onChange={(e) => setFormData({ ...formData, bast_nomor: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('bast_nomor') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('bast_nomor')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Tanggal BAST
            </label>
            <input
              type="date"
              value={formData.bast_tanggal}
              onChange={(e) => setFormData({ ...formData, bast_tanggal: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('bast_tanggal') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('bast_tanggal')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Unggah Berkas BAST (PDF/JPG/PNG, maks. 10 MB)
            </label>
            <input
              ref={bastInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleBastChange}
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
                    if (bastInputRef.current) bastInputRef.current.value = '';
                  }}
                  className="text-rose-500 hover:text-rose-600 shrink-0"
                  title="Hapus file terpilih"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            {!bastFile && existingBastUrl && (
              <a
                href={existingBastUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-primary hover:underline"
              >
                <ExternalLink size={11} />
                <span>Lihat berkas BAST tersimpan</span>
              </a>
            )}
            {getFieldError('bast_file') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('bast_file')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Unggah Foto Barang (JPG/PNG, maks. 5 MB)
            </label>
            <input
              ref={fotoInputRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={handleFotoChange}
              className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary"
            />
            {fotoBarangFile && (
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 rounded-lg">
                <span className="truncate">
                  {fotoBarangFile.name} ({(fotoBarangFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFotoBarangFile(null);
                    if (fotoInputRef.current) fotoInputRef.current.value = '';
                  }}
                  className="text-rose-500 hover:text-rose-600 shrink-0"
                  title="Hapus file terpilih"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            {!fotoBarangFile && existingFotoUrl && (
              <a
                href={existingFotoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-primary hover:underline"
              >
                <ExternalLink size={11} />
                <span>Lihat foto barang tersimpan</span>
              </a>
            )}
            {getFieldError('foto_barang') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('foto_barang')}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Catatan Aset (Opsional)
            </label>
            <textarea
              rows={2}
              placeholder="Kelengkapan aksesoris, nomor seri, atau catatan tambahan..."
              value={formData.catatan}
              onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('catatan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('catatan')}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            className="flex items-center gap-2"
          >
            {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
            <span>{editingItem ? 'Simpan Perubahan' : 'Tambah Aset'}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BmnBarangFormModal;