import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import Input from "../../../../components/ui/Input";
import Select from "../../../../components/ui/Select";

/**
 * PenggunaFormModal Component
 * 
 * Modal form Tambah, Ubah, atau Lihat Rincian Pengguna beserta perannya.
 */
const PenggunaFormModal = ({
  isOpen,
  onClose,
  modalMode,
  formData,
  setFormData,
  onSubmit,
  satuanKerjaList = [],
  roleList = [],
}) => {
  const isView = modalMode === "view";

  const toggleRole = (roleName) => {
    if (isView) return;
    const curRoles = formData.roles || [];
    if (curRoles.includes(roleName)) {
      setFormData((prev) => ({ ...prev, roles: curRoles.filter((r) => r !== roleName) }));
    } else {
      setFormData((prev) => ({ ...prev, roles: [...curRoles, roleName] }));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${modalMode === "add" ? "Tambah" : modalMode === "edit" ? "Edit" : "Detail"} Pengguna`}
      className="max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Satuan Kerja
            </label>
            <Select
              value={formData.satuan_kerja_kode || ""}
              onChange={(e) => setFormData((prev) => ({ ...prev, satuan_kerja_kode: e.target.value }))}
              disabled={isView}
            >
              <option value="">Pilih Satuan Kerja...</option>
              {satuanKerjaList.map((s) => (
                <option key={s.kode || s.id} value={s.kode || s.id}>
                  [{s.kode}] {s.nama}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Username <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.username}
              onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
              placeholder="Username login"
              disabled={isView}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Email BPS <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="email@bps.go.id"
              disabled={isView}
              required
            />
          </div>

          {modalMode !== "view" && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Password {modalMode === "edit" ? "(Kosongkan jika tidak diubah)" : "*"}
              </label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Minimal 8 karakter"
                required={modalMode === "add"}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <Select
              value={formData.status ? 1 : 0}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: parseInt(e.target.value) === 1 }))}
              disabled={isView}
            >
              <option value={1}>Aktif</option>
              <option value={0}>Tidak Aktif</option>
            </Select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Peran Pengguna (Roles)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-3 border border-gray-200 dark:border-gray-700 rounded-xl">
            {roleList.map((role) => {
              const rName = role.name || role;
              const isChecked = (formData.roles || []).includes(rName);
              return (
                <label key={role.id || rName} className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer p-1 rounded hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleRole(rName)}
                    disabled={isView}
                    className="w-4 h-4 text-primary rounded"
                  />
                  <span>{rName}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          {!isView && (
            <Button type="submit" intent="submit">
              Simpan
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default PenggunaFormModal;
