import React from 'react';
import { Pencil, Trash2, FileText, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import Card from '../../../../components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../../components/ui/Table';
import { Badge, statusBadge, jenisBadge } from './BookingInfoCards';

export const BookingSidebar = ({
  booking,
  canSubmit,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onSubmitDoc
}) => {
  const approvalTI = booking.approvals?.find?.((a) => a.jenis_approval === 'ti');
  const approvalUmum = booking.approvals?.find?.((a) => a.jenis_approval === 'umum');

  const formatApprovalWaktu = (val) => {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d)) return String(val).replace('T', ' ');
    const tgl = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const jam = String(d.toTimeString?.() || d.toLocaleTimeString?.() || val).slice(0, 5).replace(':', '.') + ' WIB';
    return `${tgl}, ${jam}`;
  };

  return (
    <div className="space-y-6">
      <Card title="Ringkasan" titleClassName="text-base font-semibold">
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 dark:text-gray-400">Status</span>
            {statusBadge(booking.status)}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 dark:text-gray-400">Jenis</span>
            {jenisBadge(booking.jenis_rapat)}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 dark:text-gray-400">Dokumen</span>
            <span className="font-medium">{booking.documents?.length || 0} file</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 dark:text-gray-400">Tindak Lanjut</span>
            <span className="font-medium">{booking.tindakLanjut?.length || 0} item</span>
          </div>
          {(canEdit || canDelete) && (
            <div className="pt-3 mt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800/40 dark:text-blue-300 transition-colors cursor-pointer"
                >
                  <Pencil size={16} /> Edit Booking
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-900/20 dark:border-red-800/40 dark:text-red-300 transition-colors cursor-pointer"
                >
                  <Trash2 size={16} /> Hapus Booking
                </button>
              )}
            </div>
          )}
        </div>
      </Card>

      {canSubmit && (
        <Card className="!p-0 overflow-hidden">
          <div className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/20 dark:to-primary/10 border-b border-primary/20 dark:border-primary/30">
            <p className="text-sm font-semibold text-primary">Sudah siap dokumen?</p>
            <p className="text-xs text-primary/80 dark:text-primary-light/80 mt-0.5">Lengkapi dokumentasi dan tindak lanjut hasil rapat.</p>
          </div>
          <div className="p-4">
            <button
              type="button"
              onClick={onSubmitDoc}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors shadow-sm cursor-pointer"
            >
              <FileText size={16} /> Submit Dokumen Rapat
            </button>
          </div>
        </Card>
      )}

      {/* Status Approval */}
      <Card title="Status Approval" titleClassName="text-base font-semibold">
        <div className="space-y-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-gray-900 dark:text-white">Approval Umum</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Offline / Hybrid</p>
              </div>
              <div className="text-right shrink-0">
                {booking.jenis_rapat === 'online' ? (
                  <span className="text-gray-400 text-xs">Tidak diperlukan</span>
                ) : approvalUmum ? (
                  approvalUmum.status === 'approve' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-xs"><CheckCircle2 size={14} /> Disetujui</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium text-xs"><XCircle size={14} /> Ditolak</span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-yellow-600 dark:text-yellow-400 font-medium text-xs"><AlertCircle size={14} /> Menunggu</span>
                )}
              </div>
            </div>
            {approvalUmum?.catatan && (
              <div className="whitespace-pre-wrap break-words text-xs text-gray-600 dark:text-gray-400 px-2 py-1.5 rounded-md bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/40">
                {approvalUmum.catatan}
              </div>
            )}
            {approvalUmum?.approved_at && (
              <p className="text-xs text-gray-500 dark:text-gray-400">{formatApprovalWaktu(approvalUmum.approved_at)}</p>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-700 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-gray-900 dark:text-white">Approval TI</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Online / Hybrid</p>
              </div>
              <div className="text-right shrink-0">
                {booking.jenis_rapat === 'offline' ? (
                  <span className="text-gray-400 text-xs">Tidak diperlukan</span>
                ) : approvalTI ? (
                  approvalTI.status === 'approve' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-xs"><CheckCircle2 size={14} /> Disetujui</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium text-xs"><XCircle size={14} /> Ditolak</span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-yellow-600 dark:text-yellow-400 font-medium text-xs"><AlertCircle size={14} /> Menunggu</span>
                )}
              </div>
            </div>
            {approvalTI?.catatan && (
              <div className="whitespace-pre-wrap break-words text-xs text-gray-600 dark:text-gray-400 px-2 py-1.5 rounded-md bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/40">
                {approvalTI.catatan}
              </div>
            )}
            {approvalTI?.approved_at && (
              <p className="text-xs text-gray-500 dark:text-gray-400">{formatApprovalWaktu(approvalTI.approved_at)}</p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
