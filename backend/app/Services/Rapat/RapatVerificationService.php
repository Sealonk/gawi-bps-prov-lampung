<?php

namespace App\Services\Rapat;

use App\Models\RapatApproval;
use App\Models\RapatBooking;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Service Layer untuk proses verifikasi persetujuan booking rapat
 * oleh Operator TI (akun Zoom) dan Operator Umum (ruangan rapat).
 */
class RapatVerificationService
{
    /**
     * Jalankan verifikasi (approve/reject) booking rapat beserta cek bentrok jadwal.
     */
    public function verify(RapatBooking $booking, Request $request, $user): array
    {
        $isOperatorTI = RoleGroups::hasGroup($user, 'rapat_operator_ti');
        $isOperatorUmum = RoleGroups::hasGroup($user, 'rapat_operator_umum');
        $action = $request->action;
        $catatan = $request->catatan;

        DB::beginTransaction();
        try {
            if ($isOperatorTI && in_array($booking->jenis_rapat, ['online', 'hybrid'], true)) {
                $tiError = $this->processTiVerification($booking, $request, $user, $action, $catatan);
                if ($tiError !== null) {
                    DB::rollBack();

                    return $tiError;
                }
            }

            if ($isOperatorUmum && in_array($booking->jenis_rapat, ['offline', 'hybrid'], true)) {
                $umumError = $this->processUmumVerification($booking, $user, $action, $catatan);
                if ($umumError !== null) {
                    DB::rollBack();

                    return $umumError;
                }
            }

            $this->updateBookingStatusFromApprovals($booking);
            $booking->save();
            DB::commit();

            return ['success' => true, 'booking' => $booking->load(['approvals', 'rapatRoom', 'zoomAccount'])];
        } catch (\Throwable $e) {
            DB::rollBack();

            return ['success' => false, 'code' => 500, 'message' => 'Verifikasi gagal: '.$e->getMessage()];
        }
    }

    private function processTiVerification(RapatBooking $booking, Request $request, $user, string $action, ?string $catatan): ?array
    {
        if ($request->zoom_account_id) {
            $booking->zoom_account_id = $request->zoom_account_id;
            $booking->save();
        }

        if ($action === 'approve') {
            if (! $booking->zoom_account_id) {
                return ['success' => false, 'code' => 422, 'message' => 'Akun Zoom belum dipilih.'];
            }
            if ($this->hasResourceConflict($booking, 'zoom_account_id', $booking->zoom_account_id)) {
                return ['success' => false, 'code' => 422, 'message' => 'Akun Zoom bertabrakan dengan jadwal rapat lain.'];
            }
            if ($request->zoom_link) {
                $booking->zoom_link = $request->zoom_link;
                $booking->save();
            }
        }

        RapatApproval::updateOrCreate(
            ['rapat_booking_id' => $booking->id, 'jenis_approval' => 'ti'],
            ['approved_by' => $user->id, 'status' => $action === 'approve' ? 'approve' : 'reject', 'approved_at' => now(), 'catatan' => $catatan]
        );

        return null;
    }

    private function processUmumVerification(RapatBooking $booking, $user, string $action, ?string $catatan): ?array
    {
        if ($action === 'approve') {
            if (! $booking->rapat_room_id) {
                return ['success' => false, 'code' => 422, 'message' => 'Ruangan belum dipilih.'];
            }
            if ($this->hasResourceConflict($booking, 'rapat_room_id', $booking->rapat_room_id)) {
                return ['success' => false, 'code' => 422, 'message' => 'Ruangan bertabrakan dengan jadwal rapat lain.'];
            }
        }

        RapatApproval::updateOrCreate(
            ['rapat_booking_id' => $booking->id, 'jenis_approval' => 'umum'],
            ['approved_by' => $user->id, 'status' => $action === 'approve' ? 'approve' : 'reject', 'approved_at' => now(), 'catatan' => $catatan]
        );

        return null;
    }

    private function hasResourceConflict(RapatBooking $booking, string $column, $resourceId): bool
    {
        return RapatBooking::where($column, $resourceId)
            ->where('id', '!=', $booking->id)
            ->where('status', '!=', RapatBooking::STATUS_DITOLAK)
            ->where('tanggal', '<=', $booking->tanggal_selesai ?? $booking->tanggal)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$booking->tanggal])
            ->where(fn ($q) => $q->where('waktu_mulai', '<', $booking->waktu_selesai)->where('waktu_selesai', '>', $booking->waktu_mulai))
            ->exists();
    }

    private function updateBookingStatusFromApprovals(RapatBooking $booking): void
    {
        $approvals = RapatApproval::where('rapat_booking_id', $booking->id)->get();
        if ($approvals->contains('status', 'reject')) {
            $booking->status = RapatBooking::STATUS_DITOLAK;

            return;
        }

        $tiApproved = $booking->jenis_rapat === 'offline' || $approvals->where('jenis_approval', 'ti')->contains('status', 'approve');
        $umumApproved = $booking->jenis_rapat === 'online' || $approvals->where('jenis_approval', 'umum')->contains('status', 'approve');

        if ($tiApproved && $umumApproved) {
            $booking->status = RapatBooking::STATUS_DISETUJUI;
        }
    }
}
