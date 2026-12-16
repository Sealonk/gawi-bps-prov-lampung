import React, { useState, useEffect } from "react";
import { Shield, Check, X } from "lucide-react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import MultiSelect from "../../../../components/ui/MultiSelect";

const MODE_OPTIONS = [
  {
    value: "add",
    label: "Tambahkan Role",
    desc: "Menambah role baru tanpa menghapus role lama pengguna.",
  },
  {
    value: "remove",
    label: "Cabut Role",
    desc: "Menghapus role yang dipilih dari pengguna terpilih.",
  },
  {
    value: "replace",
    label: "Ganti Semua Role",
    desc: "Mengganti seluruh role lama dengan daftar role yang dipilih.",
  },
];

/**
 * Modal pengelolaan role massal (Tambah / Cabut / Ganti) pada Master Pengguna.
 */
const BulkRoleModal = ({
  isOpen,
  onClose,
  selectedCount = 0,
  totalFilteredCount = 0,
  roleOptions = [],
  submitting = false,
  onSubmit,
}) => {
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [mode, setMode] = useState("add");
  const [applyToAllFiltered, setApplyToAllFiltered] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedRoles([]);
      setMode("add");
      setApplyToAllFiltered(false);
    }
  }, [isOpen]);

  const handleConfirm = (e) => {
    e.preventDefault();
    onSubmit({
      roles: selectedRoles,
      mode,
      select_all_filtered: applyToAllFiltered,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Kelola Role Massal" size="md">
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-sm">
          <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
            <Shield size={16} className="text-primary" />
            <span>
              {applyToAllFiltered
                ? `Target: Seluruh ${totalFilteredCount} pengguna sesuai filter aktif`
                : `Target: ${selectedCount} pengguna terpilih pada halaman ini`}
            </span>
          </div>
          {totalFilteredCount > selectedCount && (
            <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <input
                type="checkbox"
                checked={applyToAllFiltered}
                onChange={(e) => setApplyToAllFiltered(e.target.checked)}
                className="size-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span>
                Terapkan ke <strong>semua {totalFilteredCount} pengguna</strong> yang sesuai filter (lintas halaman)
              </span>
            </label>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Mode Aksi <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {MODE_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 transition-colors ${
                  mode === opt.value
                    ? "border-primary bg-primary/5 dark:bg-primary/10"
                    : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                }`}
              >
                <input
                  type="radio"
                  name="bulk-role-mode"
                  value={opt.value}
                  checked={mode === opt.value}
                  onChange={() => setMode(opt.value)}
                  className="mt-0.5 shrink-0 text-primary focus:ring-primary"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-900 dark:text-white">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-gray-500 dark:text-gray-400">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Pilih Role <span className="text-red-500">*</span>
          </label>
          <MultiSelect
            options={roleOptions}
            value={selectedRoles}
            onChange={setSelectedRoles}
            placeholder="Cari dan pilih role (mis. aktivitas-operator)..."
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
          <Button type="button" variant="secondary" leftIcon={<X size={16} />} onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={submitting || selectedRoles.length === 0}
            leftIcon={<Check size={16} />}
          >
            {submitting ? "Memproses..." : "Terapkan Role"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BulkRoleModal;
