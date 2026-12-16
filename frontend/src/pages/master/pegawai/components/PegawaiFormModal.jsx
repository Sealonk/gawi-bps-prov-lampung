import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import AsyncSearchableSelect from '../../../../components/ui/AsyncSearchableSelect';
import { lookupSatuanKerja } from '../../../../services/satuanKerjaService';
import { lookupTimKerja } from '../../../../services/timKerjaService';

/**
 * PegawaiFormModal Component
 * 
 * Modal form Tambah, Ubah, atau Lihat Detail Pegawai.
 */
const PegawaiFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  satuanKerjaList = [],
  timKerjaList = [],
  initialSatuanKerjaLabel,
  initialTimKerjaLabel,
  user
}) => {
  const fetchSatuanKerjaOptions = async (searchTerm = '') => {
    try {
      const result = await lookupSatuanKerja({ per_page: 20, search: searchTerm, active_only: 1 });
      let items = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : result?.data?.data || [];
      return items.map(s => ({ label: s.nama, value: s.kode }));
    } catch (error) {
      console.error('Gagal mengambil data satuan kerja:', error);
      return [];
    }
  };

  const fetchTimKerjaOptions = async (searchTerm = '') => {
    try {
      const params = { per_page: 20, search: searchTerm, active_only: 1 };
      if (user?.satuan_kerja_kode) params.satuan_kerja_kode = user.satuan_kerja_kode;
      const result = await lookupTimKerja(params);
      let items = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : result?.data?.data || [];
      if (user?.satuan_kerja_kode) items = items.filter(t => t.satuan_kerja_kode == user.satuan_kerja_kode);
      return items.map(t => ({ label: `[${t.kode}] ${t.nama}`, value: t.id }));
    } catch (error) {
      console.error('Gagal mengambil data tim kerja:', error);
      return [];
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${modalMode === 'add' ? 'Tambah' : modalMode === 'edit' ? 'Edit' : 'Detail'} Pegawai`}
      className="max-w-4xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Satuan Kerja</label>
            <AsyncSearchableSelect
              loadOptions={fetchSatuanKerjaOptions}
              defaultOptions={satuanKerjaList.slice(0, 50).map(s => ({ label: s.nama, value: s.kode }))}
              value={formData.satuan_kerja_kode}
              onChange={(val) => setFormData(prev => ({ ...prev, satuan_kerja_kode: val }))}
              placeholder="Cari Satuan Kerja..."
              disabled={modalMode === 'view'}
              initialLabel={initialSatuanKerjaLabel}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tim Kerja</label>
            <AsyncSearchableSelect
              loadOptions={fetchTimKerjaOptions}
              defaultOptions={timKerjaList
                .filter(t => !user?.satuan_kerja_kode || t.satuan_kerja_kode == user.satuan_kerja_kode)
                .slice(0, 50)
                .map(t => ({ label: `[${t.kode}] ${t.nama}`, value: t.id }))}
              value={formData.tim_kerja_id}
              onChange={(val) => setFormData(prev => ({ ...prev, tim_kerja_id: val }))}
              placeholder="Cari Tim Kerja..."
              disabled={modalMode === 'view'}
              initialLabel={initialTimKerjaLabel}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama</label>
            <input
              type="text"
              value={formData.nama}
              onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Gelar</label>
            <input
              type="text"
              value={formData.nama_gelar}
              onChange={(e) => setFormData(prev => ({ ...prev, nama_gelar: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">NIP Baru</label>
            <input
              type="text"
              value={formData.nip_baru}
              onChange={(e) => setFormData(prev => ({ ...prev, nip_baru: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">NIP Lama</label>
            <input
              type="text"
              value={formData.nip_lama}
              onChange={(e) => setFormData(prev => ({ ...prev, nip_lama: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Jenis Kelamin</label>
            <select
              value={formData.jenis_kelamin}
              onChange={(e) => setFormData(prev => ({ ...prev, jenis_kelamin: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nomor HP</label>
            <input
              type="text"
              value={formData.nomor_hp}
              onChange={(e) => setFormData(prev => ({ ...prev, nomor_hp: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email BPS</label>
            <input
              type="email"
              value={formData.email_bps}
              onChange={(e) => setFormData(prev => ({ ...prev, email_bps: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email Personal</label>
            <input
              type="email"
              value={formData.email_personal}
              onChange={(e) => setFormData(prev => ({ ...prev, email_personal: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Jabatan</label>
            <input
              type="text"
              value={formData.jabatan}
              onChange={(e) => setFormData(prev => ({ ...prev, jabatan: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Golongan</label>
            <input
              type="text"
              value={formData.golongan}
              onChange={(e) => setFormData(prev => ({ ...prev, golongan: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pangkat</label>
            <input
              type="text"
              value={formData.pangkat}
              onChange={(e) => setFormData(prev => ({ ...prev, pangkat: e.target.value }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              value={formData.status ? 1 : 0}
              onChange={(e) => setFormData(prev => ({ ...prev, status: parseInt(e.target.value) === 1 }))}
              disabled={modalMode === 'view'}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            >
              <option value={1}>Aktif</option>
              <option value={0}>Tidak Aktif</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          {modalMode !== 'view' && (
            <Button type="submit" intent="submit">
              Simpan
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default PegawaiFormModal;
