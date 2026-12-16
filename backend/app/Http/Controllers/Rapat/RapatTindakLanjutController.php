<?php

namespace App\Http\Controllers\Rapat;

use App\Http\Controllers\Controller;
use App\Models\RapatBooking;
use App\Models\RapatTindakLanjut;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

class RapatTindakLanjutController extends Controller
{
    public function index(Request $request)
    {
        $query = RapatTindakLanjut::with(['rapatBooking.satuanKerja', 'rapatBooking.rapatRoom', 'pic']);

        $user = Auth::guard('sanctum')->user() ?? $request->user();
        $isAdminRapat = RoleGroups::hasGroup($user, 'rapat_admin');
        if (! $isAdminRapat) {
            $userNip = $user?->nip_baru ?? $user?->pegawai?->nip_baru ?? null;
            $isRapatUser = RoleGroups::hasGroup($user, 'rapat_user');
            if (! $userNip && ! $isRapatUser) {
                $query->whereRaw('1 = 0');
            }
        }

        if ($request->filled('rapat_booking_id')) {
            $query->where('rapat_booking_id', $request->rapat_booking_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('bulan')) {
            $query->whereMonth('created_at', $request->bulan);
        }

        if ($request->filled('tahun')) {
            $tahun = $request->tahun;
            $query->where(function ($q) use ($tahun) {
                $q->whereYear('rapat_tindak_lanjut.created_at', $tahun)
                    ->orWhereHas('rapatBooking', function ($subQ) use ($tahun) {
                        $subQ->whereYear('tanggal', $tahun);
                    });
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->whereHas('rapatBooking', function ($q) use ($request) {
                $q->where('satuan_kerja_kode', $request->satuan_kerja_kode);
            });
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('rapat_tindak_lanjut.uraian', 'like', "%{$search}%")
                    ->orWhereHas('pic', function ($q2) use ($search) {
                        $q2->where('nama', 'like', "%{$search}%");
                    })
                    ->orWhereHas('rapatBooking', function ($q3) use ($search) {
                        $q3->where('nama_kegiatan', 'like', "%{$search}%");
                    });
            });
        }

        $perPage = $request->query('per_page', 15);
        $data = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    public function export(Request $request)
    {
        $query = RapatTindakLanjut::with(['rapatBooking.satuanKerja', 'rapatBooking.rapatRoom', 'pic']);

        $user = Auth::guard('sanctum')->user() ?? $request->user();
        $isAdminRapat = RoleGroups::hasGroup($user, 'rapat_admin');
        if (! $isAdminRapat) {
            $userNip = $user?->nip_baru ?? $user?->pegawai?->nip_baru ?? null;
            $isRapatUser = RoleGroups::hasGroup($user, 'rapat_user');
            if (! $userNip && ! $isRapatUser) {
                $query->whereRaw('1 = 0');
            }
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('tahun')) {
            $tahun = $request->tahun;
            $query->where(function ($q) use ($tahun) {
                $q->whereYear('rapat_tindak_lanjut.created_at', $tahun)
                    ->orWhereHas('rapatBooking', function ($subQ) use ($tahun) {
                        $subQ->whereYear('tanggal', $tahun);
                    });
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->whereHas('rapatBooking', function ($q) use ($request) {
                $q->where('satuan_kerja_kode', $request->satuan_kerja_kode);
            });
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('rapat_tindak_lanjut.uraian', 'like', "%{$search}%")
                    ->orWhereHas('pic', function ($q2) use ($search) {
                        $q2->where('nama', 'like', "%{$search}%");
                    })
                    ->orWhereHas('rapatBooking', function ($q3) use ($search) {
                        $q3->where('nama_kegiatan', 'like', "%{$search}%");
                    });
            });
        }

        $rows = $query->latest()->get();

        $filename = 'tindak-lanjut-' . Carbon::now()->format('Ymd-His') . '.xlsx';

        $export = new class($rows) implements \Maatwebsite\Excel\Concerns\FromCollection, \Maatwebsite\Excel\Concerns\WithHeadings, \Maatwebsite\Excel\Concerns\ShouldAutoSize {
            public function __construct(public $rows) {}

            public function collection()
            {
                return $this->rows->map(function ($item, $i) {
                    return [
                    $i + 1,
                    $item->rapatBooking?->nama_kegiatan ?? '-',
                    $item->rapatBooking?->satuanKerja?->nama_satuan_kerja ?? $item->rapatBooking?->satuan_kerja_kode ?? '-',
                    $item->rapatBooking?->tanggal ? Carbon::parse($item->rapatBooking->tanggal)->format('d/m/Y') : '-',
                    $item->uraian ?? '-',
                    $item->pic?->nama_gelar ?? $item->pic?->nama ?? ($item->pic_nip_baru ? "NIP: {$item->pic_nip_baru}" : ($item->penanggung_jawab_nip_baru ? "NIP: {$item->penanggung_jawab_nip_baru}" : '-')),
                    $item->pic_nip_baru ?? $item->penanggung_jawab_nip_baru ?? '-',
                    $item->status ?? '-',
                    ($item->progress ?? 0) . '%',
                    $item->deadline ? Carbon::parse($item->deadline)->format('d/m/Y') : '-',
                    $item->catatan ?? '-',
                ];
                });
            }

            public function headings(): array
            {
                return [
                    'No',
                    'Nama Kegiatan',
                    'Satuan Kerja',
                    'Tanggal Rapat',
                    'Uraian Tindak Lanjut',
                    'PIC (Penanggung Jawab)',
                    'NIP PIC',
                    'Status',
                    'Progress',
                    'Deadline',
                    'Catatan',
                ];
            }
        };

        return Excel::download($export, $filename, \Maatwebsite\Excel\Excel::XLSX);
    }

    public function store(Request $request)
    {
        $request->validate([
            'rapat_booking_id' => 'required|exists:rapat_bookings,id',
            'uraian' => 'required|string',
            'penanggung_jawab_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'pic_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'deadline' => 'nullable|date',
            'status' => 'nullable|in:belum,sedang,selesai',
            'progress' => 'nullable|integer|min:0|max:100',
            'catatan' => 'nullable|string',
        ]);

        $payload = $request->all();
        if (empty($payload['pic_nip_baru'] ?? null) && ! empty($payload['penanggung_jawab_nip_baru'] ?? null)) {
            $payload['pic_nip_baru'] = $payload['penanggung_jawab_nip_baru'];
        }

        $tindakLanjut = RapatTindakLanjut::create($payload);

        return response()->json([
            'status' => 'success',
            'message' => 'Tindak lanjut created successfully',
            'data' => $tindakLanjut->load(['rapatBooking', 'pic']),
        ], 201);
    }

    public function show(string $id)
    {
        $tindakLanjut = RapatTindakLanjut::with(['rapatBooking.satuanKerja', 'rapatBooking.rapatRoom', 'pic'])->find($id);

        if (! $tindakLanjut) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tindak lanjut not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $tindakLanjut,
        ]);
    }

    public function update(Request $request, string $id)
    {
        $tindakLanjut = RapatTindakLanjut::find($id);

        if (! $tindakLanjut) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tindak lanjut not found',
            ], 404);
        }

        $request->validate([
            'uraian' => 'string',
            'penanggung_jawab_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'pic_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'deadline' => 'nullable|date',
            'status' => 'nullable|in:belum,sedang,selesai',
            'progress' => 'nullable|integer|min:0|max:100',
            'catatan' => 'nullable|string',
        ]);

        $payload = $request->all();
        if (empty($payload['pic_nip_baru'] ?? null) && ! empty($payload['penanggung_jawab_nip_baru'] ?? null)) {
            $payload['pic_nip_baru'] = $payload['penanggung_jawab_nip_baru'];
        }

        $tindakLanjut->update($payload);

        // Sync rapat booking status if all tindak lanjut are completed
        $booking = $tindakLanjut->rapatBooking;
        if ($booking && in_array($booking->status, [RapatBooking::STATUS_DOKUMENTASI, RapatBooking::STATUS_TINDAK_LANJUT])) {
            $totalTL = RapatTindakLanjut::where('rapat_booking_id', $booking->id)->count();
            $selesaiTL = RapatTindakLanjut::where('rapat_booking_id', $booking->id)->where('status', 'selesai')->count();
            if ($totalTL > 0 && $totalTL === $selesaiTL) {
                $booking->status = RapatBooking::STATUS_SELESAI;
                $booking->save();
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Tindak lanjut updated successfully',
            'data' => $tindakLanjut->load(['rapatBooking', 'pic']),
        ]);
    }

    public function destroy(string $id)
    {
        $tindakLanjut = RapatTindakLanjut::find($id);

        if (! $tindakLanjut) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tindak lanjut not found',
            ], 404);
        }

        $tindakLanjut->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Tindak lanjut deleted successfully',
        ]);
    }
}
