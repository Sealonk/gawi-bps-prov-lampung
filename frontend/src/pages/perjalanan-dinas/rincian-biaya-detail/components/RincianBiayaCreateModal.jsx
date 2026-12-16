import React from 'react';
import PropTypes from 'prop-types';
import { Plus, X, Upload, FileText, Check } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { formatCurrencyID } from '../../../../lib/dateUtils';

/**
 * Modal Tambah Rincian Biaya Tambahan
 */
const RincianBiayaCreateModal = ({
  open,
  onClose,
  pelaksanas,
  newBiayaForm,
  onChangeField,
  onFileChange,
  onRemoveFile,
  onSubmit,
  onGenerateHotel,
  onGenerateKendaraan,
  generatingSurat,
  akunKode,
  canManageUangRepresentatif = false
}) => {
  const isHotel30 = newBiayaForm.jenis === 'Penginapan 30%';
  const isTranslok524113 = newBiayaForm.jenis === 'Transport/Taksi Bandara' && String(akunKode) === '524113';
  const computedTotal =
    Number(newBiayaForm.quantity || 0) * Number(newBiayaForm.unitAmount || 0) ||
    Number(newBiayaForm.total || 0);

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Tambah Rincian Biaya Tambahan"
      size="xl"
      className="animate-modal-slide-up"
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Pelaksana *
          </label>
          <Select
            value={newBiayaForm.pelaksanaId}
            onChange={(e) => onChangeField('pelaksanaId', e.target.value)}
          >
            <option value="">Pilih Pelaksana</option>
            {pelaksanas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama || p.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Jenis Biaya *
          </label>
          <Select
            value={newBiayaForm.jenis}
            onChange={(e) => onChangeField('jenis', e.target.value)}
          >
            <option value="">Pilih Jenis Biaya</option>
            <option value="Transport/Taksi Bandara">Transport/Taksi Bandara</option>
            <option value="Uang Harian Selama">Uang Harian</option>
            <option value="Penginapan 30%">Penginapan 30%</option>
            <option value="Penginapan">Penginapan</option>
            <option value="Tiket Pesawat">Tiket Pesawat</option>
            <option value="E-Toll">E-Toll</option>
            {canManageUangRepresentatif && (
              <option value="Uang Representatif">Uang Representatif</option>
            )}
          </Select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Jumlah (Frekuensi / Hari) *
            </label>
            <Input
              type="number"
              min="1"
              value={newBiayaForm.quantity}
              onChange={(e) => onChangeField('quantity', e.target.value)}
              placeholder="Contoh: 1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Satuan Biaya (Rp) *
            </label>
            <Input
              type="number"
              min="0"
              value={newBiayaForm.unitAmount}
              onChange={(e) => onChangeField('unitAmount', e.target.value)}
              placeholder="Contoh: 150000"
            />
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-500 uppercase">Total Dihitung</span>
          <span className="text-base font-bold text-primary">
            {formatCurrencyID(computedTotal, true)}
          </span>
        </div>

        {/* Opsi Masuk Daftar Pengeluaran Riil (DPR) */}
        <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 p-3">
          <label className={`flex items-start gap-2.5 ${isHotel30 ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={isHotel30 ? true : !!newBiayaForm.is_dpr}
              disabled={isHotel30}
              onChange={(e) => onChangeField('is_dpr', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-amber-400 text-primary focus:ring-primary"
            />
            <span className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              <strong className="block font-semibold">Masukkan ke Daftar Pengeluaran Riil (DPR)</strong>
              {isHotel30
                ? 'Penginapan 30% otomatis masuk ke halaman DPR.'
                : 'Centang opsi ini jika biaya (mis. transportasi tanpa bukti resmi) perlu dicantumkan pada halaman DPR.'}
            </span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Keterangan {isHotel30 && '*'}
          </label>
          <Input
            value={newBiayaForm.keterangan}
            onChange={(e) => onChangeField('keterangan', e.target.value)}
            placeholder={
              isHotel30
                ? 'Alasan tidak menginap di hotel...'
                : 'Contoh: Bandara Radin Inten II - Kantor'
            }
          />
        </div>

        {/* Generate Format Surat Pernyataan jika perlu */}
        {(isHotel30 || isTranslok524113) && (
          <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg space-y-2">
            <p className="text-xs text-amber-800 dark:text-amber-200 font-medium">
              Jenis biaya ini memerlukan Surat Pernyataan resmi:
            </p>
            {isHotel30 && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<FileText size={14} className="text-amber-600" />}
                onClick={onGenerateHotel}
                disabled={generatingSurat}
              >
                {generatingSurat ? 'Membuat Dokumen...' : 'Download Template Surat Tidak Menginap'}
              </Button>
            )}
            {isTranslok524113 && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<FileText size={14} className="text-amber-600" />}
                onClick={onGenerateKendaraan}
                disabled={generatingSurat}
              >
                {generatingSurat ? 'Membuat Dokumen...' : 'Download Template Surat Tanpa Kendaraan Dinas'}
              </Button>
            )}
          </div>
        )}

        {/* Upload Bukti File */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Unggah Berkas Bukti (PDF, Maks 1MB)
          </label>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <Upload size={14} />
              <span>Pilih PDF</span>
              <input type="file" accept="application/pdf" className="hidden" onChange={onFileChange} />
            </label>
            {Array.isArray(newBiayaForm.files) && newBiayaForm.files.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded">
                <span className="truncate max-w-[200px]">{newBiayaForm.files[0].name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveFile(0)}
                  className="text-red-500 hover:text-red-700 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
          <Button variant="outline" size="sm" leftIcon={<X size={14} />} onClick={onClose}>
            Batal
          </Button>
          <Button size="sm" leftIcon={<Check size={14} />} onClick={onSubmit}>
            Simpan ke Daftar
          </Button>
        </div>
      </div>
    </Modal>
  );
};

RincianBiayaCreateModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  pelaksanas: PropTypes.array.isRequired,
  newBiayaForm: PropTypes.object.isRequired,
  onChangeField: PropTypes.func.isRequired,
  onFileChange: PropTypes.func.isRequired,
  onRemoveFile: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onGenerateHotel: PropTypes.func.isRequired,
  onGenerateKendaraan: PropTypes.func.isRequired,
  generatingSurat: PropTypes.bool.isRequired,
  akunKode: PropTypes.string,
  canManageUangRepresentatif: PropTypes.bool
};

export default RincianBiayaCreateModal;
