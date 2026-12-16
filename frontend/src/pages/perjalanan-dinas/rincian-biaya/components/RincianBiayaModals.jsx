import React from 'react';
import { FileDown, Loader2, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';

export const RincianBiayaModals = ({
  isExportModalOpen,
  onCloseExport,
  exportColumns,
  setExportColumns,
  onProcessExport,
  isSpdModalOpen,
  onCloseSpd,
  pelaksanaOptions = [],
  selectedPelaksana = null,
  spdFormData,
  setSpdFormData,
  onPelaksanaChange,
  onGeneratePdf,
  isGeneratingPdf = false,
  selectedPelaksanaRow = null,
  onClosePelaksanaModal,
}) => {
  const canGenerate =
    Boolean(spdFormData.pelaksana_id) &&
    Boolean(String(spdFormData.spd_no || '').trim()) &&
    Boolean(spdFormData.spd_tanggal) &&
    Boolean(selectedPelaksana?.has_rincian) &&
    Number(selectedPelaksana?.status_kehadiran) === 1;

  const modalPelaksanaList = Array.isArray(selectedPelaksanaRow?.pelaksana_details)
    ? selectedPelaksanaRow.pelaksana_details
    : Array.isArray(selectedPelaksanaRow?.pelaksana)
      ? selectedPelaksanaRow.pelaksana.map((nama, idx) => ({ id: idx, nama }))
      : [];

  return (
    <>
      {/* Modal Export Excel */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={onCloseExport}
        title="Export Data Rincian Biaya"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Pilih kolom yang ingin disertakan dalam file Excel:
          </p>
          <div className="space-y-2">
            {Object.keys(exportColumns).map((col) => (
              <label key={col} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 capitalize cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportColumns[col]}
                  onChange={(e) => setExportColumns((prev) => ({ ...prev, [col]: e.target.checked }))}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                {col.replace(/_/g, ' ')}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onCloseExport} leftIcon={<X size={16} />}>
              Batal
            </Button>
            <Button onClick={onProcessExport} intent="submit" leftIcon={<FileDown size={16} />}>
              Download Excel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Input Data SPD & Generate PDF Rincian Biaya */}
      <Modal
        isOpen={isSpdModalOpen}
        onClose={() => !isGeneratingPdf && onCloseSpd()}
        title="Input Data SPD & Generate PDF"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Pilih pelaksana serta lengkapi Nomor SPD dan Tanggal SPD untuk menyimpan SPD sekaligus men-generate PDF Rincian Biaya.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Pelaksana <span className="text-red-500">*</span>
            </label>
            <Select
              value={spdFormData.pelaksana_id}
              onChange={(e) => onPelaksanaChange?.(e.target.value)}
              disabled={isGeneratingPdf || pelaksanaOptions.length === 0}
            >
              <option value="">Pilih Pelaksana</option>
              {pelaksanaOptions.map((pelaksana) => (
                <option key={pelaksana.id} value={pelaksana.value}>
                  {pelaksana.label}
                </option>
              ))}
            </Select>
            {pelaksanaOptions.length === 0 && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                Pelaksana surat tugas tidak tersedia.
              </p>
            )}
            {selectedPelaksana && !selectedPelaksana.has_rincian && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                Pelaksana ini belum memiliki data rincian biaya.
              </p>
            )}
            {selectedPelaksana && selectedPelaksana.has_rincian && Number(selectedPelaksana.status_kehadiran) !== 1 && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                Pelaksana tercatat tidak berangkat perjalanan dinas sehingga SPD tidak dapat digenerate.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nomor SPD <span className="text-red-500">*</span>
            </label>
            <Input
              value={spdFormData.spd_no}
              onChange={(e) => setSpdFormData((prev) => ({ ...prev, spd_no: e.target.value }))}
              placeholder="Contoh: SPD.123/1800/2026"
              disabled={isGeneratingPdf}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Tanggal SPD <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              value={spdFormData.spd_tanggal}
              onChange={(e) => setSpdFormData((prev) => ({ ...prev, spd_tanggal: e.target.value }))}
              disabled={isGeneratingPdf}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={onCloseSpd}
              disabled={isGeneratingPdf}
              leftIcon={<X size={16} />}
            >
              Batal
            </Button>
            <Button
              onClick={onGeneratePdf}
              intent="submit"
              disabled={isGeneratingPdf || !canGenerate}
              leftIcon={isGeneratingPdf ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
            >
              {isGeneratingPdf ? 'Memproses...' : 'Generate PDF'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Daftar Pelaksana Surat Tugas */}
      <Modal
        isOpen={Boolean(selectedPelaksanaRow)}
        onClose={onClosePelaksanaModal}
        title="Daftar Pelaksana Surat Tugas"
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-gray-50 dark:bg-gray-800/70 p-3.5 rounded-xl border border-gray-100 dark:border-gray-700 space-y-1">
            <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">
              Nomor Surat Tugas
            </p>
            <p className="text-sm font-bold text-gray-900 dark:text-white">
              {selectedPelaksanaRow?.nomor_surat_tugas || selectedPelaksanaRow?.nomor_surat || '-'}
            </p>
            {(selectedPelaksanaRow?.judul_kegiatan || selectedPelaksanaRow?.tujuan_kegiatan) && (
              <p className="text-xs text-gray-600 dark:text-gray-300">
                {selectedPelaksanaRow.judul_kegiatan || selectedPelaksanaRow.tujuan_kegiatan}
              </p>
            )}
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-700 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
            {modalPelaksanaList.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                Tidak ada data pelaksana.
              </div>
            ) : (
              modalPelaksanaList.map((p, idx) => {
                const isBerangkat = p.status_kehadiran == null ? true : Number(p.status_kehadiran) === 1;
                return (
                  <div key={p.id || idx} className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-gray-800">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {p.nama || '-'}
                        </p>
                        {p.is_ketua_tim && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            Ketua Tim
                          </span>
                        )}
                      </div>
                      {p.nip_nik && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          NIP/NIK: {p.nip_nik}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {p.tipe_pelaksana && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 capitalize">
                          {p.tipe_pelaksana}
                        </span>
                      )}
                      {!isBerangkat && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                          Tidak Berangkat
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex justify-end pt-1">
            <Button variant="outline" onClick={onClosePelaksanaModal} leftIcon={<X size={16} />}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
