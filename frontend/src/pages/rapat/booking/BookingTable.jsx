import React from 'react';
import {
  Info,
  Pencil,
  Trash2,
  CheckCircle,
  Upload,
  Download,
} from 'lucide-react';
import Button from '../../../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';
import { formatDateRange } from '../../../lib/dateUtils';
import { getBookingRoomNames } from '../../../utils/rapatRoomHelper';
import { statusColors, statusLabels } from './useRapatBookingList';

/**
 * Komponen Tabel Booking Rapat
 * Menampilkan baris kegiatan, jenis, waktu, status, dan tombol aksi workflow
 */
const BookingTable = ({
  data,
  loading,
  pagination,
  isOperatorTI,
  isOperatorUmum,
  canDeleteBooking,
  canEditBookingItem,
  canSubmitDokumenFor,
  canUploadPeserta,
  isPesertaKosong,
  onView,
  onEdit,
  onSubmitDokumen,
  onDelete,
  onOpenVerify,
  onDownloadAll,
}) => {
  const renderWorkflowButtons = (item) => {
    const buttons = [];

    const jenis = String(item.jenis_rapat || '').trim().toLowerCase();
    const status = String(item.status || '').trim().toLowerCase();
    const approvals = Array.isArray(item.approvals) ? item.approvals : [];
    const tiApproved = approvals.some(
      (a) => String(a.jenis_approval || '').trim().toLowerCase() === 'ti' && String(a.status || '').trim().toLowerCase() === 'approve'
    );
    const umumApproved = approvals.some(
      (a) => String(a.jenis_approval || '').trim().toLowerCase() === 'umum' && String(a.status || '').trim().toLowerCase() === 'approve'
    );
    const isVerifiableStatus =
      status === 'draf' || status === 'draft' || status === 'ditolak' || status === 'menunggu_approval';

    const canVerifyTI =
      isOperatorTI &&
      (jenis === 'online' || jenis === 'hybrid') &&
      (isVerifiableStatus || (!tiApproved && status !== 'selesai'));
    const canVerifyUmum =
      isOperatorUmum &&
      (jenis === 'offline' || jenis === 'hybrid') &&
      (isVerifiableStatus || (!umumApproved && status !== 'selesai'));

    if (canVerifyTI || canVerifyUmum) {
      buttons.push(
        <Button
          key="verify"
          intent="verify"
          onClick={() => onOpenVerify(item)}
          title="Verifikasi"
          aria-label="Verifikasi"
          leftIcon={<CheckCircle size={16} />}
        />
      );
    }

    if (item.status === 'disetujui' && canSubmitDokumenFor(item)) {
      buttons.push(
        <Button
          key="submit"
          intent="submit"
          onClick={() => onSubmitDokumen(item)}
          title="Submit Dokumen"
          aria-label="Submit Dokumen"
          leftIcon={<Upload size={16} />}
        />
      );
    }

    if (item.status === 'dokumentasi' || item.status === 'selesai') {
      buttons.push(
        <Button
          key="download"
          intent="submit"
          onClick={() => onDownloadAll(item)}
          title="Download Semua Dokumen"
          aria-label="Download Semua Dokumen"
          leftIcon={<Download size={16} />}
        />
      );
    }

    return buttons;
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
            <TableHeaderCell>Kegiatan</TableHeaderCell>
            <TableHeaderCell>Jenis</TableHeaderCell>
            <TableHeaderCell>Waktu &amp; Lokasi</TableHeaderCell>
            <TableHeaderCell>Pembuat</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-center">Aksi</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400">
                {loading ? 'Sedang memuat data...' : 'Tidak ada data'}
              </TableCell>
            </TableRow>
          ) : (
            data.map((item, index) => {
              const pembuat = item.pembuatBooking?.nama || item.created_by_email || '-';
              const canEdit = canEditBookingItem(item);

              return (
                <TableRow key={item.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <TableCell className="text-center">
                    {(pagination.page - 1) * pagination.limit + index + 1}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-gray-900 dark:text-white">{item.nama_kegiatan}</div>
                  </TableCell>
                  <TableCell>
                    {item.jenis_rapat}
                  </TableCell>
                  <TableCell>
                    <div>{formatDateRange(item.tanggal, item.tanggal_selesai || item.tanggal)}</div>
                    <div className="text-xs text-gray-500">
                      {item.waktu_mulai ? String(item.waktu_mulai).slice(0, 5).replace(':', '.') + ' WIB' : '-'} – {item.waktu_selesai ? String(item.waktu_selesai).slice(0, 5).replace(':', '.') + ' WIB' : '-'}
                    </div>
                    <div className="text-xs text-gray-500">{getBookingRoomNames(item) || 'Online'}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-gray-900 dark:text-white text-sm">{pembuat}</div>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${statusColors[item.status] || statusColors.default}`}
                    >
                      {statusLabels[item.status] || item.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      {canEdit && (
                        <Button
                          intent="edit"
                          onClick={() => onEdit(item)}
                          title="Edit Booking"
                          aria-label="Edit Booking"
                          leftIcon={<Pencil size={16} />}
                        />
                      )}
                      {canUploadPeserta(item) && isPesertaKosong(item) && (
                        <Button
                          intent="info"
                          onClick={() => onEdit(item)}
                          title="Upload Peserta Rapat"
                          aria-label="Upload Peserta Rapat"
                          leftIcon={<Upload size={16} />}
                        />
                      )}
                      <Button
                        intent="view"
                        onClick={() => onView(item)}
                        title="Lihat Detail"
                        aria-label="Lihat Detail"
                        leftIcon={<Info size={16} />}
                      />
                      {renderWorkflowButtons(item)}
                      {canDeleteBooking && (
                        <Button
                          intent="delete"
                          onClick={() => onDelete(item)}
                          title="Hapus Booking"
                          aria-label="Hapus Booking"
                          leftIcon={<Trash2 size={16} />}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default BookingTable;
