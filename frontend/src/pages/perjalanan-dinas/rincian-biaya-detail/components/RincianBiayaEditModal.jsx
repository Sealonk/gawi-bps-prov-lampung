import React from 'react';
import PropTypes from 'prop-types';
import { X, Check } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { formatCurrencyID } from '../../../../lib/dateUtils';

/**
 * Modal Edit Rincian Biaya
 */
const RincianBiayaEditModal = ({
  open,
  onClose,
  editBiaya,
  onChangeField,
  onSave,
  saving,
  pelaksanas,
  canManageUangRepresentatif = false
}) => {
  if (!editBiaya) return null;
  const isHotel30 = editBiaya.jenis === 'Penginapan 30%';
  const computedTotal =
    Number(editBiaya.quantity || 0) * Number(editBiaya.unitAmount || 0) ||
    Number(editBiaya.total || 0);

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Edit Rincian Biaya"
      size="lg"
      className="animate-modal-slide-up"
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Pelaksana *
          </label>
          <Select
            value={editBiaya.pelaksanaId}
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
            value={editBiaya.jenis}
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
              Jumlah *
            </label>
            <Input
              type="number"
              min="1"
              value={editBiaya.quantity}
              onChange={(e) => onChangeField('quantity', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Satuan (Rp) *
            </label>
            <Input
              type="number"
              min="0"
              value={editBiaya.unitAmount}
              onChange={(e) => onChangeField('unitAmount', e.target.value)}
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
              checked={isHotel30 ? true : !!editBiaya.is_dpr}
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
            Keterangan
          </label>
          <Input
            value={editBiaya.keterangan}
            onChange={(e) => onChangeField('keterangan', e.target.value)}
            placeholder="Keterangan tambahan..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
          <Button variant="outline" size="sm" leftIcon={<X size={14} />} onClick={onClose}>
            Batal
          </Button>
          <Button size="sm" leftIcon={<Check size={14} />} onClick={onSave} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Perbarui'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

RincianBiayaEditModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  editBiaya: PropTypes.object,
  onChangeField: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  saving: PropTypes.bool.isRequired,
  pelaksanas: PropTypes.array.isRequired,
  canManageUangRepresentatif: PropTypes.bool
};

export default RincianBiayaEditModal;
