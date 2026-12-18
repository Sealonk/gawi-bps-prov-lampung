import React, { useState, useEffect, useMemo } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';

const BmnPengajuanFormModal = ({
  isOpen,
  onClose,
  editingItem,
  user,
  satuanKerjaList,
  registeredBarangs,
  isSubmitting,
  errors,
  onSubmit,
}) => {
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
    status: 'menunggu_persetujuan',
  });
  const [lampiranFile, setLampiranFile] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setFormData({
        kategori: editingItem.kategori || 'tik',
        jenis_pengajuan: editingItem.jenis_pengajuan || 'peminjaman',
        bmn_barang_id: editingItem.bmn_barang_id || '',
        satuan_kerja_kode: editingItem.satuan_kerja_kode || '',
        nama_barang: editingItem.nama_barang || '',
        jenis_bmn: editingItem.jenis_bmn || '',
        merk_tipe: editingItem.merk_tipe || '',
        jumlah: editingItem.jumlah || 1,
        pemohon_nama: editingItem.pemohon_nama || '',
        pemohon_nip_baru: editingItem.pemohon_nip_baru || '',
        pemohon_email: editingItem.pemohon_email || '',
        keperluan: editingItem.keperluan || '',
        tanggal_mulai: editingItem.tanggal_mulai ? editingItem.tanggal_mulai.slice(0, 10) : '',
        tanggal_selesai: editingItem.tanggal_selesai ? editingItem.tanggal_selesai.slice(0, 10) : '',
        nomor_sk_penghapusan: editingItem.nomor_sk_penghapusan || '',
        status: editingItem.status || 'menunggu_persetujuan',
      });
    } else {
      setFormData({
        kategori: 'tik',
        jenis_pengajuan: 'peminjaman',
        bmn_barang_id: '',
        satuan_kerja_kode: user?.satuan_kerja_kode || '1800',
        nama_barang: '',
        jenis_bmn: 'Laptop',
        merk_tipe: '',
        jumlah: 1,
        pemohon_nama: user?.name || '',
        pemohon_nip_baru: user?.nip_baru || '',
        pemohon_email: user?.email || '',
        keperluan: '',
        tanggal_mulai: '',
        tanggal_selesai: '',
        nomor_sk_penghapusan: '',
        status: 'menunggu_persetujuan',
      });
    }
    setLampiranFile(null);
  }, [isOpen, editingItem, user]);

  const filteredBarangs = useMemo(() => {
    if (formData.jenis_pengajuan === 'penghapusan') {
      const rusakBerat = registeredBarangs.filter((b) => b.kondisi === 'Rusak Berat');
      return rusakBerat.length ? rusakBerat : registeredBarangs;
    }
    return registeredBarangs;
  }, [registeredBarangs, formData.jenis_pengajuan]);

  const handleSelectBarang = (barangId) => {
    if (!barangId) {
      setFormData((p) => ({ ...p, bmn_barang_id: '' }));
      return;
    }
    const b = registeredBarangs.find((it) => String(it.id) === String(barangId));
    if (b) {
      setFormData((p) => ({
        ...p,
        bmn_barang_id: b.id,
        kategori: b.kategori,
        jenis_bmn: b.jenis_bmn,
        nama_barang: b.nama_barang,
        merk_tipe: `${b.merk || ''}${b.tipe ? ` ${b.tipe}` : ''}`.trim(),
        satuan_kerja_kode: b.satuan_kerja_kode || p.satuan_kerja_kode,
      }));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingItem ? 'Edit Permohonan BMN' : 'Formulir Pengajuan & Pemusnahan BMN'} size="lg">
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(formData, lampiranFile); }} className="space-y-4">
        {formData.jenis_pengajuan === 'penghapusan' && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <div>
              <p className="font-bold">Prosedur Penghapusan / Pemusnahan BMN Rusak Berat</p>
              <p className="mt-0.5">Pilih aset dengan kondisi <strong>Rusak Berat</strong> dari daftar inventaris, cantumkan nomor usulan/SK penghapusan, dan unggah foto dokumentasi kerusakan fisik.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Jenis Layanan Pengajuan *</label>
            <Select value={formData.jenis_pengajuan} onChange={(e) => setFormData({ ...formData, jenis_pengajuan: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="peminjaman">Peminjaman / Penggunaan Sementara</option>
              <option value="penyerahan">Penyerahan (Penetapan Pemegang BAST)</option>
              <option value="pemeliharaan">Pemeliharaan / Perbaikan BMN Rusak</option>
              <option value="pengadaan_baru">Usulan Kebutuhan / Pengadaan Baru</option>
              <option value="penghapusan">Penghapusan / Pemusnahan BMN Rusak Berat</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Kategori BMN *</label>
            <Select value={formData.kategori} onChange={(e) => setFormData({ ...formData, kategori: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
              <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
            </Select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {formData.jenis_pengajuan === 'penghapusan' ? 'Pilih Aset Rusak Berat Terdaftar *' : 'Pilih dari Daftar Aset BMN Terdaftar (Opsional)'}
            </label>
            <Select value={formData.bmn_barang_id || ''} onChange={(e) => handleSelectBarang(e.target.value)} className="w-full text-sm rounded-xl" required={formData.jenis_pengajuan === 'penghapusan'}>
              <option value="">-- Pilih Aset Terdaftar --</option>
              {filteredBarangs.map((b) => (
                <option key={b.id} value={b.id}>
                  [{b.kode_barang} / {b.nup}] {b.nama_barang} ({b.jenis_bmn} — Kondisi: {b.kondisi})
                </option>
              ))}
            </Select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nama Barang *</label>
            <input type="text" value={formData.nama_barang} onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
            {errors?.nama_barang && <p className="text-xs text-red-500 mt-1">{errors.nama_barang[0]}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Merk / Spesifikasi</label>
            <input type="text" value={formData.merk_tipe} onChange={(e) => setFormData({ ...formData, merk_tipe: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Satuan Kerja Pemohon</label>
            <Select value={formData.satuan_kerja_kode} onChange={(e) => setFormData({ ...formData, satuan_kerja_kode: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="">Pilih Satker</option>
              {satuanKerjaList.map((s) => (
                <option key={s.kode} value={s.kode}>[{s.kode}] {s.nama}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nama Pemohon *</label>
            <input type="text" value={formData.pemohon_nama} onChange={(e) => setFormData({ ...formData, pemohon_nama: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">NIP Baru Pemohon</label>
            <input type="text" value={formData.pemohon_nip_baru} onChange={(e) => setFormData({ ...formData, pemohon_nip_baru: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          {formData.jenis_pengajuan === 'penghapusan' ? (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nomor Usulan / SK Penghapusan KPKNL (Jika Ada)</label>
              <input type="text" placeholder="Contoh: S-124/WKN.05/KNL.01/2026" value={formData.nomor_sk_penghapusan} onChange={(e) => setFormData({ ...formData, nomor_sk_penghapusan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal Mulai</label>
                <input type="date" value={formData.tanggal_mulai} onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal Selesai (Peminjaman)</label>
                <input type="date" value={formData.tanggal_selesai} onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
              </div>
            </>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Keperluan / Uraian Alasan Pengajuan *</label>
            <textarea rows={3} placeholder="Jelaskan kebutuhan operasional, rincian kerusakan, atau kronologi pemusnahan..." value={formData.keperluan} onChange={(e) => setFormData({ ...formData, keperluan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {formData.jenis_pengajuan === 'penghapusan' ? 'Unggah Foto Kerusakan & Surat Usulan (PDF / Gambar)' : 'Unggah Surat Permohonan / Lampiran (PDF / Gambar)'}
            </label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setLampiranFile(e.target.files?.[0] || null)} className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="flex items-center gap-2">
            {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
            <span>{editingItem ? 'Simpan Perubahan' : 'Kirim Pengajuan'}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BmnPengajuanFormModal;