import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import { Download } from "lucide-react";

/**
 * PenggunaExportModal Component
 * 
 * Modal pemilihan kolom untuk diexport ke format Excel.
 */
const PenggunaExportModal = ({
  isOpen,
  onClose,
  exportColumns,
  setExportColumns,
  onProcessExport
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Data Pengguna"
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-500">
          Pilih kolom data pengguna yang ingin diexport:
        </p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(exportColumns).map(([key, val]) => (
            <label key={key} className="flex items-center gap-2 p-1.5 text-xs text-gray-700 dark:text-gray-300 cursor-pointer rounded hover:bg-gray-50">
              <input
                type="checkbox"
                checked={val}
                onChange={() => setExportColumns(prev => ({ ...prev, [key]: !prev[key] }))}
                className="w-4 h-4 text-primary rounded"
              />
              <span className="capitalize">{key.replace(/_/g, " ")}</span>
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={onProcessExport} leftIcon={<Download size={16} />}>
            Export Excel
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default PenggunaExportModal;
