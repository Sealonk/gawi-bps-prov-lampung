import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import { Download, X } from "lucide-react";

/**
 * SatuanKerjaExportModal Component
 * 
 * Modal seleksi kolom untuk export data Satuan Kerja ke format Excel.
 * Otomatis memiliki animasi transisi bawah ke tengah dari Modal GAWI.
 */
const SatuanKerjaExportModal = ({
  isOpen,
  onClose,
  exportColumns,
  setExportColumns,
  onProcessExport,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Data Satuan Kerja"
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Pilih kolom yang ingin diexport ke dalam file Excel:
        </p>

        <div className="grid grid-cols-2 gap-3">
          {Object.entries(exportColumns).map(([key, value]) => (
            <label key={key} className="flex items-center space-x-3 cursor-pointer p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
              <input
                type="checkbox"
                checked={value}
                onChange={() => setExportColumns((prev) => ({ ...prev, [key]: !prev[key] }))}
                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                {key.replace(/_/g, " ")}
              </span>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>
            Batal
          </Button>
          <Button onClick={onProcessExport} intent="submit" leftIcon={<Download size={16} />}>
            Export Excel
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default SatuanKerjaExportModal;
