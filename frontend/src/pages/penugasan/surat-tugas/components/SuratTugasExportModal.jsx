import React from "react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";

/**
 * SuratTugasExportModal Component
 * 
 * Modal pemilihan kolom untuk diexport ke format Excel.
 */
const SuratTugasExportModal = ({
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
      title="Export Data"
      className="max-w-md"
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Pilih kolom yang ingin diexport:
        </p>
        <div className="space-y-2">
          {Object.keys(exportColumns).map((key) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={exportColumns[key]}
                onChange={(e) =>
                  setExportColumns((prev) => ({
                    ...prev,
                    [key]: e.target.checked,
                  }))
                }
                className="rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span className="text-sm capitalize">{key.replace(/_/g, " ")}</span>
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={onProcessExport}
            className="bg-primary hover:bg-primary-dark text-white"
          >
            Export
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default SuratTugasExportModal;
