import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import AsyncSearchableSelect from "../../../../components/ui/AsyncSearchableSelect";
import { Save, X } from "lucide-react";

/**
 * SatuanKerjaFormModal Component
 * 
 * Form modal Tambah, Ubah, atau Lihat Rincian Satuan Kerja.
 * Otomatis mewarisi transisi slide-up (dari bawah ke tengah) dari Modal GAWI.
 */
const SatuanKerjaFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  fetchPegawai,
  pegawaiList,
  initialKepalaLabel,
}) => {
  const isView = modalMode === "view";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${modalMode === "add" ? "Tambah" : modalMode === "edit" ? "Edit" : "Detail"} Satuan Kerja`}
      className="max-w-xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-4">
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Kode
              </label>
              <input
                type="text"
                value={formData.kode}
                onChange={(e) => setFormData((prev) => ({ ...prev, kode: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                required
              />
            </div>
            <div className="col-span-8">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nama
              </label>
              <input
                type="text"
                value={formData.nama}
                onChange={(e) => setFormData((prev) => ({ ...prev, nama: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Ibukota
              </label>
              <input
                type="text"
                value={formData.ibukota}
                onChange={(e) => setFormData((prev) => ({ ...prev, ibukota: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Alamat
            </label>
            <textarea
              value={formData.alamat}
              onChange={(e) => setFormData((prev) => ({ ...prev, alamat: e.target.value }))}
              disabled={isView}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 resize-none text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Kode Pos
              </label>
              <input
                type="text"
                value={formData.kode_pos}
                onChange={(e) => setFormData((prev) => ({ ...prev, kode_pos: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Telepon
              </label>
              <input
                type="text"
                value={formData.telepon}
                onChange={(e) => setFormData((prev) => ({ ...prev, telepon: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Website
            </label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData((prev) => ({ ...prev, website: e.target.value }))}
              disabled={isView}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kepala Satuan Kerja
            </label>
            <AsyncSearchableSelect
              loadOptions={fetchPegawai}
              defaultOptions={pegawaiList}
              value={formData.kepala_nip_baru}
              onChange={(val) => setFormData((prev) => ({ ...prev, kepala_nip_baru: val }))}
              placeholder="Pilih Kepala Satker"
              disabled={isView}
              initialLabel={initialKepalaLabel}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: parseInt(e.target.value) }))}
              disabled={isView}
              className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
            >
              <option value={1}>Aktif</option>
              <option value={0}>Tidak Aktif</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>
            Batal
          </Button>
          {!isView && (
            <Button type="submit" intent="submit" leftIcon={<Save size={16} />}>
              Simpan
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default SatuanKerjaFormModal;
