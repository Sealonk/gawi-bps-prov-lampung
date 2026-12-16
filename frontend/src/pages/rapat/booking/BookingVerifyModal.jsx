import React from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import { formatDateRange } from '../../../lib/dateUtils';

/**
 * Modal Verifikasi Booking Rapat
 * Menangani form approval atau penolakan booking, alokasi akun Zoom, dan catatan
 */
const BookingVerifyModal = ({
  isOpen,
  onClose,
  selectedBooking,
  verifyAction,
  setVerifyAction,
  verifyCatatan,
  setVerifyCatatan,
  verifyZoomLink,
  setVerifyZoomLink,
  verifyZoomAccountId,
  setVerifyZoomAccountId,
  zoomAccountOptions,
  isOperatorTI,
  onVerify,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Verifikasi Booking">
      {selectedBooking && (
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-sm font-medium text-blue-900 dark:text-blue-200">{selectedBooking.nama_kegiatan}</p>
            <p className="text-xs text-blue-700 dark:text-blue-300">
              {formatDateRange(selectedBooking.tanggal, selectedBooking.tanggal_selesai || selectedBooking.tanggal)} |{' '}
              {selectedBooking.waktu_mulai ? String(selectedBooking.waktu_mulai).slice(0, 5).replace(':', '.') + ' WIB' : '-'} –{' '}
              {selectedBooking.waktu_selesai ? String(selectedBooking.waktu_selesai).slice(0, 5).replace(':', '.') + ' WIB' : '-'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aksi</label>
            <Select value={verifyAction} onChange={(e) => setVerifyAction(e.target.value)}>
              <option value="approve">Approve</option>
              <option value="reject">Reject</option>
            </Select>
          </div>

          {isOperatorTI && (selectedBooking.jenis_rapat === 'online' || selectedBooking.jenis_rapat === 'hybrid') && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Akun Zoom <span className="text-red-500">*</span>
                </label>
                <Select value={verifyZoomAccountId} onChange={(e) => setVerifyZoomAccountId(e.target.value)}>
                  <option value="">Pilih Akun Zoom</option>
                  {zoomAccountOptions.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      [{acc.satuan_kerja?.kode || acc.kode_satker || '-'}] {acc.nama_akun || acc.email || `Akun ${acc.id}`}
                    </option>
                  ))}
                </Select>
                {verifyAction === 'approve' && !verifyZoomAccountId && (
                  <p className="text-xs text-red-500 mt-1">Akun Zoom wajib dipilih saat Approve Online/Hybrid.</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Zoom Link</label>
                <input
                  type="url"
                  value={verifyZoomLink}
                  onChange={(e) => setVerifyZoomLink(e.target.value)}
                  placeholder="https://zoom.us/j/..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Catatan</label>
            <textarea
              value={verifyCatatan}
              onChange={(e) => setVerifyCatatan(e.target.value)}
              rows={3}
              placeholder="Catatan verifikasi..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              leftIcon={<X size={16} />}
            >
              Batal
            </Button>
            <Button
              onClick={onVerify}
              intent={verifyAction === 'approve' ? 'verify' : 'delete'}
              leftIcon={verifyAction === 'approve' ? <CheckCircle size={16} /> : <XCircle size={16} />}
            >
              {verifyAction === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default BookingVerifyModal;
