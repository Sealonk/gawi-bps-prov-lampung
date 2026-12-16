import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import Input from "../../../../components/ui/Input";
import Select from "../../../../components/ui/Select";
import { Save, X } from "lucide-react";

/**
 * PokFormModal Component
 * 
 * Form modal Tambah/Ubah/Lihat POK BPS.
 * Memiliki animasi transisi muncul dari bawah ke tengah (animate-modal-slide-up).
 */
const PokFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  satuanKerjaList = [],
}) => {
  const isView = modalMode === "view";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const modalTitle =
    modalMode === "create"
      ? "Tambah POK"
      : modalMode === "duplicate"
        ? "Duplikat POK"
        : modalMode === "edit"
          ? "Edit POK"
          : "Detail POK";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      className="max-w-4xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Tahun Anggaran</label>
            <Input
              type="number"
              name="tahun_anggaran"
              value={formData.tahun_anggaran}
              onChange={handleChange}
              disabled={isView}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Satuan Kerja</label>
            <Select
              name="satuan_kerja_kode"
              value={formData.satuan_kerja_kode}
              onChange={handleChange}
              disabled={isView}
              required
            >
              <option value="">Pilih Satuan Kerja...</option>
              {satuanKerjaList.map((satker) => {
                const kode = satker.kode_satuan_kerja || satker.kode;
                const nama = satker.nama_satuan_kerja || satker.nama;
                return (
                  <option key={kode} value={kode}>
                    {nama} ({kode})
                  </option>
                );
              })}
            </Select>
          </div>
        </div>

        {/* Program & Kegiatan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Kode &amp; Nama Program</label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Kode" name="kode_program" value={formData.kode_program} onChange={handleChange} disabled={isView} required />
              <div className="col-span-2">
                <Input placeholder="Nama Program" name="nama_program" value={formData.nama_program} onChange={handleChange} disabled={isView} required />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Kode &amp; Nama Kegiatan</label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Kode" name="kode_kegiatan" value={formData.kode_kegiatan} onChange={handleChange} disabled={isView} required />
              <div className="col-span-2">
                <Input placeholder="Nama Kegiatan" name="nama_kegiatan" value={formData.nama_kegiatan} onChange={handleChange} disabled={isView} required />
              </div>
            </div>
          </div>
        </div>

        {/* Output & Sub Output */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">KRO (Output)</label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Kode KRO" name="kode_output" value={formData.kode_output} onChange={handleChange} disabled={isView} required />
              <div className="col-span-2">
                <Input placeholder="Nama KRO" name="nama_output" value={formData.nama_output} onChange={handleChange} disabled={isView} required />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">RO (Sub Output)</label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Kode RO" name="kode_sub_output" value={formData.kode_sub_output} onChange={handleChange} disabled={isView} required />
              <div className="col-span-2">
                <Input placeholder="Nama RO" name="nama_sub_output" value={formData.nama_sub_output} onChange={handleChange} disabled={isView} required />
              </div>
            </div>
          </div>
        </div>

        {/* Komponen & Akun */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Komponen &amp; Sub Komponen</label>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Kode Komp" name="kode_komponen" value={formData.kode_komponen} onChange={handleChange} disabled={isView} required />
              <Input placeholder="Kode Sub Komp" name="kode_sub_komponen" value={formData.kode_sub_komponen} onChange={handleChange} disabled={isView} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Kode &amp; Nama Akun</label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Kode Akun" name="kode_akun" value={formData.kode_akun} onChange={handleChange} disabled={isView} required />
              <div className="col-span-2">
                <Input placeholder="Nama Akun" name="nama_akun" value={formData.nama_akun} onChange={handleChange} disabled={isView} required />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">Detil Item</label>
          <Input
            name="detil"
            value={formData.detil || ""}
            onChange={handleChange}
            placeholder="Rincian detil anggaran..."
            disabled={isView}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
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

export default PokFormModal;
