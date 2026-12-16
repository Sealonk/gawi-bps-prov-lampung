<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use Illuminate\Support\Facades\DB;

/**
 * Service Layer: LaporanWorkflowService
 * 
 * Mengisolasi alur persetujuan laporan perjalanan dinas:
 * approve, unapprove, reject, finish, serta pencatatan status logs.
 */
class LaporanWorkflowService
{
    /**
     * Mencatat riwayat log perubahan status laporan.
     */
    public function logStatus(string|int $laporanId, string $status, ?string $eksekutorNipBaru = null, ?string $catatan = null): void
    {
        try {
            DB::table('perjadin_laporan_status_logs')->insert([
                'laporan_id' => $laporanId,
                'status' => $status,
                'eksekutor_nip_baru' => $eksekutorNipBaru,
                'catatan' => $catatan,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            // Abaikan kegagalan log agar tidak memblokir transaksi utama
        }
    }

    /**
     * Memproses persetujuan (Approve) laporan.
     */
    public function approve(PerjadinLaporan $laporan, $user, ?string $executorNip): array
    {
        $hasRincian = $laporan->rincianBiayas()->exists();
        $hasUnapproved = $laporan->rincianBiayas()
            ->where(fn($q) => $q->whereNull('status')->orWhere('status', false))
            ->exists();

        if ($hasRincian && $hasUnapproved) {
            return [
                'success' => false,
                'code' => 422,
                'message' => 'Tidak dapat menyetujui laporan karena masih ada rincian biaya yang belum di-approve.',
            ];
        }

        $laporan->status_laporan = 'approve';
        $laporan->save();
        $this->logStatus($laporan->id, 'approve', $executorNip);

        return [
            'success' => true,
            'message' => 'Laporan approved successfully',
            'data' => $laporan,
        ];
    }

    /**
     * Membatalkan persetujuan (Unapprove) laporan.
     */
    public function unapprove(PerjadinLaporan $laporan, $user, ?string $executorNip): array
    {
        if ($laporan->status_laporan === 'finish') {
            return ['success' => false, 'code' => 422, 'message' => 'Laporan cannot be unapproved in current status (finish)'];
        }

        if (strtolower((string) $laporan->status_laporan) !== 'approve') {
            return ['success' => false, 'code' => 422, 'message' => 'Laporan is not in approve status'];
        }

        $laporan->status_laporan = 'submit';
        $laporan->save();
        $this->logStatus($laporan->id, 'submit', $executorNip);

        return ['success' => true, 'message' => 'Laporan unapproved successfully', 'data' => $laporan];
    }

    /**
     * Menolak (Reject) laporan perjalanan dinas dengan alasan.
     */
    public function reject(PerjadinLaporan $laporan, $user, ?string $executorNip, string $alasan): array
    {
        if ($laporan->status_laporan === 'finish') {
            return ['success' => false, 'code' => 422, 'message' => 'Laporan cannot be rejected in current status (finish)'];
        }

        $laporan->status_laporan = 'reject';
        $laporan->alasan_penolakan = $alasan;
        $laporan->save();
        $this->logStatus($laporan->id, 'reject', $executorNip, $alasan);

        return ['success' => true, 'message' => 'Laporan rejected successfully', 'data' => $laporan];
    }

    /**
     * Menyelesaikan (Finish) laporan setelah proses SPJ dan rincian biaya tuntas.
     */
    public function finish(PerjadinLaporan $laporan, $user, ?string $executorNip): array
    {
        if (strtolower((string) $laporan->status_laporan) !== 'approve') {
            return ['success' => false, 'code' => 422, 'message' => 'Laporan must be approved before it can be finished'];
        }

        $laporan->status_laporan = 'finish';
        $laporan->save();
        $this->logStatus($laporan->id, 'finish', $executorNip);

        return ['success' => true, 'message' => 'Laporan marked as finish successfully', 'data' => $laporan];
    }
}
