import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import { INITIAL_BARANG_FORM } from '../../../hooks/useBmnMonitoring';

const BmnBarangFormModal = ({
  isOpen,
  onClose,
  editingItem,
  defaultKategori,
  defaultSatker,
  satuanKerjaList,
  isSubmitting,
  errors,
  onSubmit,
}) => {
  const [formData, setFormData] = useState(INITIAL_BARANG_FORM);
  const [bastFile, setBastFile] = useState(null);
  const [fotoBarangFile, setFotoBarangFile] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setFormData({
        kategori: editingItem.kategori || 'tik',
        jenis_bmn: editingItem.jenis_bmn || '',
        satuan_kerja_kode: editingItem.satuan_kerja_kode || '',
        kode_barang: editingItem.kode_barang || '',
        nup: editingItem.nup || '',
        nama_barang: editingItem.nama_barang || '',
        merk: editingItem.merk || '',
        tipe: editingItem.tipe || '',
        kondisi: editingItem.kondisi || 'Baik',
        tanggal_perolehan: editingItem.tanggal_perolehan ? editingItem.tanggal_perolehan.slice(0, 10) : '',
        nilai_perolehan: editingItem.nilai_perolehan || '',
        status_penggunaan: editingItem.status_penggunaan || '',
        no_psp: editingItem.no_psp || '',
        tanggal_psp: editingItem.tanggal_psp ? editingItem.tanggal_psp.slice(0, 10) : '',
        nama_pengguna: editingItem.nama_pengguna || editingItem.nama_pemegang || '',
        lokasi_ruangan: editingItem.lokasi_ruangan || '',
        bast_nomor: editingItem.bast_nomor || '',
        bast_tanggal: editingItem.bast_tanggal ? editingItem.bast_tanggal.slice(0, 10) : '',
        catatan: editingItem.catatan || '',
      });
    } else {
      setFormData({
        ...INITIAL_BARANG_FORM,
        kategori: defaultKategori || 'tik',
        jenis_bmn: defaultKategori === 'non_tik' ? 'Camera' : 'Laptop',
        satuan_kerja_kode: defaultSatker || '1800',
      });
    }
    setBastFile(null);
    setFotoBarangFile(null);
  }, [isOpen, editingItem, defaultKategori, defaultSatker]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData, bastFile, fotoBarangFile);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingItem ? 'Edit Data Aset BMN' : 'Tambah Data Aset BMN'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Kategori BMN *</label>
            <Select
              value={formData.kategori}
              onChange={(e) => {
                const kat = e.target.value;
                setFormData((p) => ({ ...p, kategori: kat, jenis_bmn: kat === 'tik' ? 'Laptop' : 'Camera' }));
              }}
              className="w-full text-sm rounded-xl"
            >
              <option value="tik">Khusus TIK (Laptop, Note Book, External)</option>
              <option value="non_tik">Non-TIK (Camera & Video Conference)</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Jenis BMN *</label>
            <Select value={formData.jenis_bmn} onChange={(e) => setFormData({ ...formData, jenis_bmn: e.target.value })} className="w-full text-sm rounded-xl">
              {formData.kategori === 'tik' ? (
                <>
                  <option value="Laptop">Laptop</option>
                  <option value="Note Book">Note Book</option>
                  <option value="External">External (HDD / SSD)</option>
                  <option value="PC Workstation">PC Workstation</option>
                  <option value="Server">Server</option>
                  <option value="Lainnya">Lainnya</option>
                </>
              ) : (
                <>
                  <option value="Camera">Camera</option>
                  <option value="Video Conference">Video Conference</option>
                  <option value="Audio System">Audio System</option>
                  <option value="Lainnya">Lainnya</option>
                </>
              )}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Satuan Kerja</label>
            <Select value={formData.satuan_kerja_kode} onChange={(e) => setFormData({ ...formData, satuan_kerja_kode: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="">Pilih Satker</option>
              {satuanKerjaList.map((s) => (
                <option key={s.kode} value={s.kode}>[{s.kode}] {s.nama}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Kode Barang *</label>
            <input type="text" placeholder="3.10.01.02.001" value={formData.kode_barang} onChange={(e) => setFormData({ ...formData, kode_barang: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
            {errors?.kode_barang && <p className="text-xs text-red-500 mt-1">{errors.kode_barang[0]}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">NUP *</label>
            <input type="text" placeholder="0001" value={formData.nup} onChange={(e) => setFormData({ ...formData, nup: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
            {errors?.nup && <p className="text-xs text-red-500 mt-1">{errors.nup[0]}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Kondisi Fisik *</label>
            <Select value={formData.kondisi} onChange={(e) => setFormData({ ...formData, kondisi: e.target.value })} className="w-full text-sm rounded-xl">
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </Select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nama Barang *</label>
            <input type="text" placeholder="Laptop Lenovo ThinkPad T14 Gen 4" value={formData.nama_barang} onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" required />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Merk</label>
            <input type="text" placeholder="Lenovo / Sony" value={formData.merk} onChange={(e) => setFormData({ ...formData, merk: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tipe / Spesifikasi</label>
            <input type="text" placeholder="Core i7 / 32GB / 1TB" value={formData.tipe} onChange={(e) => setFormData({ ...formData, tipe: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal Perolehan</label>
            <input type="date" value={formData.tanggal_perolehan} onChange={(e) => setFormData({ ...formData, tanggal_perolehan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nilai Perolehan (Rp)</label>
            <input type="number" min="0" value={formData.nilai_perolehan} onChange={(e) => setFormData({ ...formData, nilai_perolehan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {formData.kategori === 'non_tik' ? 'Nama Pengguna' : 'Nama Pemegang'}
            </label>
            <input type="text" value={formData.nama_pengguna} onChange={(e) => setFormData({ ...formData, nama_pengguna: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Lokasi / Ruangan Penyimpanan</label>
            <input type="text" placeholder="Contoh: Ruang Fungsi IPDS Lt. 2" value={formData.lokasi_ruangan} onChange={(e) => setFormData({ ...formData, lokasi_ruangan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          {formData.kategori === 'non_tik' && (
            <>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Status Penggunaan</label>
                <input type="text" value={formData.status_penggunaan} onChange={(e) => setFormData({ ...formData, status_penggunaan: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">No PSP</label>
                <input type="text" value={formData.no_psp} onChange={(e) => setFormData({ ...formData, no_psp: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal PSP</label>
                <input type="date" value={formData.tanggal_psp} onChange={(e) => setFormData({ ...formData, tanggal_psp: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nomor BAST</label>
            <input type="text" value={formData.bast_nomor} onChange={(e) => setFormData({ ...formData, bast_nomor: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal BAST</label>
            <input type="date" value={formData.bast_tanggal} onChange={(e) => setFormData({ ...formData, bast_tanggal: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Unggah Berkas BAST (PDF/JPG)</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setBastFile(e.target.files?.[0] || null)} className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Unggah Foto Barang (JPG/PNG)</label>
            <input type="file" accept=".jpg,.jpeg,.png" onChange={(e) => setFotoBarangFile(e.target.files?.[0] || null)} className="w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="flex items-center gap-2">
            {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
            <span>{editingItem ? 'Simpan Perubahan' : 'Tambah Aset'}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BmnBarangFormModal;