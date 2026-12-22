import React, { useState, useEffect, useMemo, useRef } from 'react';
import { RefreshCw, AlertTriangle, X, ExternalLink } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';

const MAX_LAMPIRAN_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (sesuai backend max:10240)
const ALLOWED_LAMPIRAN_EXTS = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];

const JENIS_BMN_SUGGESTIONS = {
  tik: ['Laptop', 'Note Book', 'External', 'PC Workstation', 'Server', 'Lainnya'],
  non_tik: ['Camera', 'Video Conference', 'Audio System', 'Lainnya'],
};

const toDateInput = (val) => (val ? String(val).slice(0, 10) : '');

const isDisposedAsset = (item) => {
  if (!item) return false;
  if (item.tanggal_penghapusan) return true;
  const status = String(item.status_penggunaan || '').toLowerCase();
  return status.includes('dihapuskan') || status.includes('dimusnahkan');
};

const BmnPengajuanFormModal = ({
  isOpen,
  onClose,
  editingItem,
  user,
  satuanKerjaList = [],
  registeredBarangs = [],
  isSubmitting = false,
  errors = {},
  onSubmit,
}) => {
  const lampiranInputRef = useRef(null);

  const [formData, setFormData] = useState({
    kategori: 'tik',
    jenis_pengajuan: 'peminjaman',
    bmn_barang_id: '',
    satuan_kerja_kode: '1800',
    nama_barang: '',
    jenis_bmn: 'Laptop',
    merk_tipe: '',
    jumlah: 1,
    pemohon_nama: '',
    pemohon_nip_baru: '',
    pemohon_email: '',
    keperluan: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    nomor_sk_penghapusan: '',
    tanggal_penghapusan: '',
    nomor_kontrak: '',
    status: 'menunggu_persetujuan',
  });
  const [lampiranFile, setLampiranFile] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (editingItem) {
      setFormData({
        kategori: editingItem.kategori || 'tik',
        jenis_pengajuan: editingItem.jenis_pengajuan || 'peminjaman',
        bmn_barang_id: editingItem.bmn_barang_id ? String(editingItem.bmn_barang_id) : '',
        satuan_kerja_kode: editingItem.satuan_kerja_kode || '',
        nama_barang: editingItem.nama_barang || '',
        jenis_bmn: editingItem.jenis_bmn || (editingItem.kategori === 'non_tik' ? 'Camera' : 'Laptop'),
        merk_tipe: editingItem.merk_tipe || '',
        jumlah: Math.max(1, Number(editingItem.jumlah) || 1),
        pemohon_nama: editingItem.pemohon_nama || '',
        pemohon_nip_baru: editingItem.pemohon_nip_baru || '',
        pemohon_email: editingItem.pemohon_email || '',
        keperluan: editingItem.keperluan || '',
        tanggal_mulai: toDateInput(editingItem.tanggal_mulai),
        tanggal_selesai: toDateInput(editingItem.tanggal_selesai),
        nomor_sk_penghapusan: editingItem.nomor_sk_penghapusan || '',
        tanggal_penghapusan: toDateInput(editingItem.tanggal_penghapusan),
        nomor_kontrak: editingItem.nomor_kontrak || '',
        status:
          editingItem.status === 'draf' || editingItem.status === 'menunggu_persetujuan'
            ? editingItem.status
            : 'menunggu_persetujuan',
      });
    } else {
      const defaultSatker =
        user?.satuan_kerja_kode || (satuanKerjaList.length === 1 ? satuanKerjaList[0].kode : '1800');
      setFormData({
        kategori: 'tik',
        jenis_pengajuan: 'peminjaman',
        bmn_barang_id: '',
        satuan_kerja_kode: defaultSatker,
        nama_barang: '',
        jenis_bmn: 'Laptop',
        merk_tipe: '',
        jumlah: 1,
        pemohon_nama: user?.name || user?.nama_lengkap || '',
        pemohon_nip_baru: user?.nip_baru || '',
        pemohon_email: user?.email || '',
        keperluan: '',
        tanggal_mulai: '',
        tanggal_selesai: '',
        nomor_sk_penghapusan: '',
        tanggal_penghapusan: '',
        nomor_kontrak: '',
        status: 'menunggu_persetujuan',
      });
    }

    setLampiranFile(null);
    setLocalError('');
    if (lampiranInputRef.current) lampiranInputRef.current.value = '';
  }, [isOpen, editingItem, user, satuanKerjaList]);

  const getFieldError = (field) => {
    const err = errors?.[field];
    if (!err) return null;
    return Array.isArray(err) ? err[0] : String(err);
  };

  // Sinkron dengan BmnPengajuanService::validateAsetRusakBerat(): penghapusan hanya boleh aset Rusak Berat yang belum dihapuskan
  const filteredBarangs = useMemo(() => {
    const activeBarangs = registeredBarangs.filter(
      (b) => !isDisposedAsset(b) || (editingItem && String(b.id) === String(editingItem.bmn_barang_id))
    );

    if (formData.jenis_pengajuan === 'penghapusan') {
      return activeBarangs.filter(
        (b) =>
          b.kondisi === 'Rusak Berat' ||
          (editingItem && String(b.id) === String(editingItem.bmn_barang_id))
      );
    }

    return activeBarangs;
  }, [registeredBarangs, formData.jenis_pengajuan, editingItem]);

  const handleJenisPengajuanChange = (nextJenis) => {
    setLocalError('');
    setFormData((prev) => {
      const next = { ...prev, jenis_pengajuan: nextJenis };

      // Pengadaan baru tidak boleh tertaut ke aset lama agar approve benar-benar mendaftarkan aset baru
      if (nextJenis === 'pengadaan_baru') {
        next.bmn_barang_id = '';
      }

      // Penghapusan hanya memperbolehkan aset aktif berstatus Rusak Berat
      if (nextJenis === 'penghapusan' && prev.bmn_barang_id) {
        const selected = registeredBarangs.find((b) => String(b.id) === String(prev.bmn_barang_id));
        if (!selected || selected.kondisi !== 'Rusak Berat' || isDisposedAsset(selected)) {
          next.bmn_barang_id = '';
          next.nama_barang = '';
          next.merk_tipe = '';
        }
      }

      return next;
    });
  };

  const handleKategoriChange = (kat) => {
    setFormData((prev) => {
      const shouldResetJenis = !prev.bmn_barang_id;
      const defaultJenis = kat === 'non_tik' ? 'Camera' : 'Laptop';
      return {
        ...prev,
        kategori: kat,
        jenis_bmn: shouldResetJenis ? defaultJenis : prev.jenis_bmn,
      };
    });
  };

  const handleSelectBarang = (barangId) => {
    setLocalError('');
    if (!barangId) {
      setFormData((p) => ({ ...p, bmn_barang_id: '' }));
      return;
    }
    const b = registeredBarangs.find((it) => String(it.id) === String(barangId));
    if (b) {
      setFormData((p) => ({
        ...p,
        bmn_barang_id: String(b.id),
        kategori: b.kategori || p.kategori,
        jenis_bmn: b.jenis_bmn || p.jenis_bmn,
        nama_barang: b.nama_barang || '',
        merk_tipe: `${b.merk || ''}${b.tipe ? ` ${b.tipe}` : ''}`.trim(),
        satuan_kerja_kode: b.satuan_kerja_kode || p.satuan_kerja_kode,
        jumlah: 1,
      }));
    }
  };

  const handleLampiranChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLocalError('');
    if (!file) {
      setLampiranFile(null);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_LAMPIRAN_EXTS.includes(ext)) {
      setLocalError('Format lampiran harus PDF, JPG, JPEG, PNG, DOC, atau DOCX.');
      setLampiranFile(null);
      if (lampiranInputRef.current) lampiranInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_LAMPIRAN_SIZE_BYTES) {
      setLocalError('Ukuran lampiran pengajuan maksimal 10 MB.');
      setLampiranFile(null);
      if (lampiranInputRef.current) lampiranInputRef.current.value = '';
      return;
    }

    setLampiranFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const payload = {
      ...formData,
      bmn_barang_id:
        formData.jenis_pengajuan === 'pengadaan_baru' ? '' : String(formData.bmn_barang_id || '').trim(),
      nama_barang: formData.nama_barang.trim(),
      jenis_bmn: formData.jenis_bmn.trim(),
      merk_tipe: formData.merk_tipe.trim(),
      jumlah: Math.max(1, parseInt(formData.jumlah, 10) || 1),
      pemohon_nama: formData.pemohon_nama.trim(),
      pemohon_nip_baru: formData.pemohon_nip_baru.trim(),
      pemohon_email: formData.pemohon_email.trim(),
      keperluan: formData.keperluan.trim(),
      nomor_sk_penghapusan: formData.nomor_sk_penghapusan.trim(),
      nomor_kontrak: formData.nomor_kontrak.trim(),
    };

    if (payload.jenis_pengajuan === 'penghapusan' && !payload.bmn_barang_id) {
      setLocalError('Pilih aset BMN berstatus Rusak Berat yang akan dihapuskan.');
      return;
    }
    if (!payload.nama_barang) {
      setLocalError('Nama barang pada pengajuan wajib diisi.');
      return;
    }
    if (!payload.pemohon_nama) {
      setLocalError('Nama pemohon / penanggung jawab wajib diisi.');
      return;
    }
    if (!payload.keperluan) {
      setLocalError('Keperluan atau alasan pengajuan wajib diisi.');
      return;
    }
    if (
      payload.jenis_pengajuan !== 'penghapusan' &&
      payload.tanggal_mulai &&
      payload.tanggal_selesai &&
      payload.tanggal_selesai < payload.tanggal_mulai
    ) {
      setLocalError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }

    onSubmit(payload, lampiranFile);
  };

  const existingLampiranUrl = editingItem?.file_lampiran_url || editingItem?.lampiran_url || null;
  const jenisSuggestions = JENIS_BMN_SUGGESTIONS[formData.kategori] || JENIS_BMN_SUGGESTIONS.tik;
  const isPenghapusan = formData.jenis_pengajuan === 'penghapusan';
  const isPengadaan = formData.jenis_pengajuan === 'pengadaan_baru';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingItem ? 'Edit Permohonan BMN' : 'Formulir Pengajuan & Pemusnahan BMN'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {localError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {localError}
          </div>
        )}

        {isPenghapusan && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <div>
              <p className="font-bold">Prosedur Penghapusan / Pemusnahan BMN Rusak Berat</p>
              <p className="mt-0.5">
                Pilih aset aktif dengan kondisi <strong>Rusak Berat</strong> dari daftar inventaris, cantumkan nomor usulan/SK penghapusan, dan unggah foto dokumentasi kerusakan fisik.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Jenis Layanan Pengajuan *
            </label>
            <Select
              value={formData.jenis_pengajuan}
              onChange={(e) => handleJenisPengajuanChange(e.target.value)}
              className="w-full text-sm rounded-xl"
            >
              <option value="peminjaman">Peminjaman / Penggunaan Sementara</option>
              <option value="penyerahan">Penyerahan (Penetapan Pemegang BAST)</option>
              <option value="pemeliharaan">Pemeliharaan / Perbaikan BMN Rusak</option>
              <option value="pengadaan_baru">Usulan Kebutuhan / Pengadaan Baru</option>
              <option value="penghapusan">Penghapusan / Pemusnahan BMN Rusak Berat</option>
            </Select>
            {getFieldError('jenis_pengajuan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('jenis_pengajuan')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Kategori BMN *
            </label>
            <Select
              value={formData.kategori}
              onChange={(e) => handleKategoriChange(e.target.value)}
              className="w-full text-sm rounded-xl"
            >
              <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
              <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
            </Select>
            {getFieldError('kategori') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('kategori')}</p>
            )}
          </div>

          {!isPengadaan && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isPenghapusan
                  ? 'Pilih Aset Rusak Berat Terdaftar *'
                  : 'Pilih dari Daftar Aset BMN Terdaftar (Opsional)'}
              </label>
              <Select
                value={formData.bmn_barang_id || ''}
                onChange={(e) => handleSelectBarang(e.target.value)}
                className="w-full text-sm rounded-xl"
                required={isPenghapusan}
              >
                <option value="">
                  {isPenghapusan && filteredBarangs.length === 0
                    ? '-- Tidak ada aset aktif berstatus Rusak Berat --'
                    : '-- Pilih Aset Terdaftar --'}
                </option>
                {filteredBarangs.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    [{b.kode_barang} / {b.nup}] {b.nama_barang} ({b.jenis_bmn} — Kondisi: {b.kondisi})
                  </option>
                ))}
              </Select>
              {isPenghapusan && filteredBarangs.length === 0 && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                  Belum ada aset aktif berkondisi Rusak Berat. Perbarui kondisi aset terlebih dahulu melalui menu monitoring sebelum mengajukan penghapusan.
                </p>
              )}
              {getFieldError('bmn_barang_id') && (
                <p className="text-[11px] text-rose-600 mt-1">{getFieldError('bmn_barang_id')}</p>
              )}
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nama Barang *
            </label>
            <input
              type="text"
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
              Jenis BMN
            </label>
            <input
              type="text"
              list="bmn-pengajuan-jenis-list"
              maxLength={100}
              placeholder={formData.kategori === 'tik' ? 'Laptop / Note Book' : 'Camera / Video Conference'}
              value={formData.jenis_bmn}
              onChange={(e) => setFormData({ ...formData, jenis_bmn: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            <datalist id="bmn-pengajuan-jenis-list">
              {jenisSuggestions.map((opt) => (
                <option key={opt} value={opt} />
              ))}
            </datalist>
            {getFieldError('jenis_bmn') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('jenis_bmn')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Merk / Spesifikasi
            </label>
            <input
              type="text"
              maxLength={150}
              value={formData.merk_tipe}
              onChange={(e) => setFormData({ ...formData, merk_tipe: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('merk_tipe') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('merk_tipe')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Satuan Kerja Pemohon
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
              Jumlah Unit
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={formData.jumlah}
              onChange={(e) => setFormData({ ...formData, jumlah: e.target.value })}
              disabled={!isPengadaan && Boolean(formData.bmn_barang_id)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:bg-gray-100 dark:disabled:bg-gray-800/60 disabled:opacity-75"
            />
            {getFieldError('jumlah') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('jumlah')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nama Pemohon *
            </label>
            <input
              type="text"
              maxLength={150}
              value={formData.pemohon_nama}
              onChange={(e) => setFormData({ ...formData, pemohon_nama: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('pemohon_nama') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('pemohon_nama')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              NIP Baru Pemohon
            </label>
            <input
              type="text"
              maxLength={30}
              placeholder="18 digit NIP sesuai master pegawai"
              value={formData.pemohon_nip_baru}
              onChange={(e) => setFormData({ ...formData, pemohon_nip_baru: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('pemohon_nip_baru') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('pemohon_nip_baru')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Email Pemohon (Opsional)
            </label>
            <input
              type="email"
              maxLength={100}
              value={formData.pemohon_email}
              onChange={(e) => setFormData({ ...formData, pemohon_email: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            {getFieldError('pemohon_email') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('pemohon_email')}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Status Penyimpanan
            </label>
            <Select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full text-sm rounded-xl"
            >
              <option value="menunggu_persetujuan">Ajukan Langsung (Menunggu Persetujuan)</option>
              <option value="draf">Simpan sebagai Draft</option>
            </Select>
            {getFieldError('status') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('status')}</p>
            )}
          </div>

          {isPengadaan && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nomor Kontrak PBJ (Opsional)
              </label>
              <input
                type="text"
                maxLength={150}
                placeholder="Contoh: SPK/1800/2026/001"
                value={formData.nomor_kontrak}
                onChange={(e) => setFormData({ ...formData, nomor_kontrak: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              />
              {getFieldError('nomor_kontrak') && (
                <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nomor_kontrak')}</p>
              )}
            </div>
          )}

          {isPenghapusan ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Nomor Usulan / SK Penghapusan KPKNL
                </label>
                <input
                  type="text"
                  maxLength={150}
                  placeholder="Contoh: S-124/WKN.05/KNL.01/2026"
                  value={formData.nomor_sk_penghapusan}
                  onChange={(e) => setFormData({ ...formData, nomor_sk_penghapusan: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {getFieldError('nomor_sk_penghapusan') && (
                  <p className="text-[11px] text-rose-600 mt-1">{getFieldError('nomor_sk_penghapusan')}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Tanggal Penghapusan (Jika Ada)
                </label>
                <input
                  type="date"
                  value={formData.tanggal_penghapusan}
                  onChange={(e) => setFormData({ ...formData, tanggal_penghapusan: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {getFieldError('tanggal_penghapusan') && (
                  <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tanggal_penghapusan')}</p>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  value={formData.tanggal_mulai}
                  onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {getFieldError('tanggal_mulai') && (
                  <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tanggal_mulai')}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Tanggal Selesai / Target Kembali
                </label>
                <input
                  type="date"
                  min={formData.tanggal_mulai || undefined}
                  value={formData.tanggal_selesai}
                  onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                />
                {getFieldError('tanggal_selesai') && (
                  <p className="text-[11px] text-rose-600 mt-1">{getFieldError('tanggal_selesai')}</p>
                )}
              </div>
            </>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Keperluan / Uraian Alasan Pengajuan *
            </label>
            <textarea
              rows={3}
              placeholder="Jelaskan kebutuhan operasional, rincian kerusakan, atau kronologi pemusnahan..."
              value={formData.keperluan}
              onChange={(e) => setFormData({ ...formData, keperluan: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              required
            />
            {getFieldError('keperluan') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('keperluan')}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {isPenghapusan
                ? 'Unggah Foto Kerusakan & Surat Usulan (PDF/Gambar/DOC, maks. 10 MB)'
                : 'Unggah Surat Permohonan / Lampiran (PDF/Gambar/DOC, maks. 10 MB)'}
            </label>
            <input
              ref={lampiranInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onChange={handleLampiranChange}
              className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary"
            />
            {lampiranFile && (
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 rounded-lg">
                <span className="truncate">
                  {lampiranFile.name} ({(lampiranFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLampiranFile(null);
                    if (lampiranInputRef.current) lampiranInputRef.current.value = '';
                  }}
                  className="text-rose-500 hover:text-rose-600 shrink-0 cursor-pointer"
                  title="Hapus file terpilih"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            {!lampiranFile && existingLampiranUrl && (
              <a
                href={existingLampiranUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-primary hover:underline"
              >
                <ExternalLink size={11} />
                <span>Lihat lampiran tersimpan</span>
              </a>
            )}
            {getFieldError('file_lampiran') && (
              <p className="text-[11px] text-rose-600 mt-1">{getFieldError('file_lampiran')}</p>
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
            <span>
              {editingItem
                ? 'Simpan Perubahan'
                : formData.status === 'draf'
                ? 'Simpan Draft'
                : 'Kirim Pengajuan'}
            </span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BmnPengajuanFormModal;