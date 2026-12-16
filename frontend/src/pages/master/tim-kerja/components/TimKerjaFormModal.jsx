import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import SearchableSelect from "../../../../components/ui/SearchableSelect";
import AsyncSearchableSelect from "../../../../components/ui/AsyncSearchableSelect";
import { Save, X } from "lucide-react";

/**
 * TimKerjaFormModal Component
 * 
 * Form Tambah, Ubah, atau Lihat Rincian Tim Kerja BPS.
 * Memiliki transisi slide-up (dari bawah ke tengah) bawaan Modal GAWI.
 */
const TimKerjaFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  satuanKerjaList = [],
  fetchPegawai,
  pegawaiList = [],
  initialKetuaLabel,
}) => {
  const isView = modalMode === "view";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${modalMode === "add" ? "Tambah" : modalMode === "edit" ? "Edit" : "Detail"} Tim Kerja`}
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
                Nama Tim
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

          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tahun
              </label>
              <input
                type="number"
                value={formData.tahun}
                onChange={(e) => setFormData((prev) => ({ ...prev, tahun: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
                required
              />
            </div>
            <div className="col-span-8">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Akronim
              </label>
              <input
                type="text"
                value={formData.akronim || ""}
                onChange={(e) => setFormData((prev) => ({ ...prev, akronim: e.target.value }))}
                disabled={isView}
                className="w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 dark:disabled:bg-gray-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Satuan Kerja
            </label>
            <SearchableSelect
              options={satuanKerjaList.map((s) => ({ label: s.nama, value: s.kode }))}
              value={formData.satuan_kerja_kode}
              onChange={(val) => setFormData((prev) => ({ ...prev, satuan_kerja_kode: val }))}
              placeholder="Pilih Satuan Kerja"
              disabled={isView}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Ketua Tim
            </label>
            <AsyncSearchableSelect
              loadOptions={fetchPegawai}
              defaultOptions={pegawaiList}
              value={formData.ketua_nip_baru}
              onChange={(val) => setFormData((prev) => ({ ...prev, ketua_nip_baru: val }))}
              placeholder="Pilih Ketua Tim"
              disabled={isView}
              initialLabel={initialKetuaLabel}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <select
              value={formData.status ? 1 : 0}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: parseInt(e.target.value) === 1 }))}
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

export default TimKerjaFormModal;
