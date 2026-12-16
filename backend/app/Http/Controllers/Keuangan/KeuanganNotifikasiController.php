<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Controller;
use App\Imports\KeuanganNotifikasiImport;
use App\Models\BankAccount;
use App\Models\Config;
use App\Models\KeuanganBlast;
use App\Models\KeuanganKategori;
use App\Models\KeuanganNotifikasi;
use App\Models\KeuanganNotifikasiDetail;
use App\Models\Mitra;
use App\Models\Pegawai;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class KeuanganNotifikasiController extends Controller
{
    /**
     * Tampilkan daftar notifikasi keuangan.
     */
    public function index(Request $request)
    {
        $query = KeuanganNotifikasi::with(['satuanKerja', 'kategori', 'details.kategori']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('batch_id')) {
            $query->where('batch_id', $request->batch_id);
        }

        if ($request->filled('kategori_id')) {
            $query->where('kategori_id', $request->kategori_id);
        }

        if ($request->filled('periode')) {
            $query->where('periode', $request->periode);
        }

        if ($request->filled('jenis')) {
            $query->where('jenis', $request->jenis);
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('tanggal_mulai')) {
            $query->whereDate('tanggal_transfer', '>=', $request->tanggal_mulai);
        }

        if ($request->filled('tanggal_selesai')) {
            $query->whereDate('tanggal_transfer', '<=', $request->tanggal_selesai);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('nama_penerima', 'like', "%{$search}%")
                  ->orWhere('nip_nik', 'like', "%{$search}%")
                  ->orWhere('no_hp', 'like', "%{$search}%")
                  ->orWhere('perihal', 'like', "%{$search}%")
                  ->orWhere('nama_bank', 'like', "%{$search}%")
                  ->orWhere('no_rekening', 'like', "%{$search}%")
                  ->orWhere('keterangan', 'like', "%{$search}%");
            });
        }

        $perPage   = (int) $request->query('per_page', 10);
        $sortBy    = $request->query('sort_by', 'id');
        $sortOrder = strtolower($request->query('sort_order', 'desc')) === 'asc' ? 'asc' : 'desc';

        $items = $query->orderBy($sortBy, $sortOrder)->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data'   => $items,
        ]);
    }

    /**
     * Ringkasan statistik notifikasi keuangan.
     */
    public function summary(Request $request)
    {
        $base = KeuanganNotifikasi::query();

        if ($request->filled('satuan_kerja_kode')) {
            $base->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('periode')) {
            $base->where('periode', $request->periode);
        }

        if ($request->filled('kategori_id')) {
            $base->where('kategori_id', $request->kategori_id);
        }

        $total        = (clone $base)->count();
        $pending      = (clone $base)->where('status', 'pending')->count();
        $terkirim     = (clone $base)->where('status', 'terkirim')->count();
        $gagal        = (clone $base)->where('status', 'gagal')->count();
        $totalNominal = (clone $base)->sum('nominal');

        $detailQuery = KeuanganNotifikasiDetail::query()
            ->join('keuangan_notifikasis', 'keuangan_notifikasis.id', '=', 'keuangan_notifikasi_details.keuangan_notifikasi_id')
            ->leftJoin('keuangan_kategoris', 'keuangan_kategoris.id', '=', 'keuangan_notifikasi_details.kategori_id');

        if ($request->filled('satuan_kerja_kode')) {
            $detailQuery->where('keuangan_notifikasis.satuan_kerja_kode', $request->satuan_kerja_kode);
        }
        if ($request->filled('periode')) {
            $detailQuery->where('keuangan_notifikasis.periode', $request->periode);
        }

        $totalPendapatan = (clone $detailQuery)
            ->where(fn ($q) => $q->where('keuangan_kategoris.jenis', '!=', 'potongan')->orWhereNull('keuangan_kategoris.jenis'))
            ->sum('keuangan_notifikasi_details.nominal');

        $totalPotongan = (clone $detailQuery)
            ->where('keuangan_kategoris.jenis', 'potongan')
            ->sum('keuangan_notifikasi_details.nominal');

        return response()->json([
            'status' => 'success',
            'data'   => [
                'total'            => $total,
                'pending'          => $pending,
                'terkirim'         => $terkirim,
                'gagal'            => $gagal,
                'total_nominal'    => (float) $totalNominal,
                'total_pendapatan' => (float) $totalPendapatan,
                'total_potongan'   => (float) $totalPotongan,
                'total_bersih'     => (float) $totalPendapatan - (float) $totalPotongan,
            ],
        ]);
    }

    // =========================================================================
    // KATEGORI NOTIFIKASI
    // =========================================================================

    /**
     * Daftar kategori notifikasi keuangan.
     */
    public function kategoriIndex(Request $request)
    {
        $query = KeuanganKategori::query();

        if ($request->filled('jenis')) {
            $query->where('jenis', $request->jenis);
        }

        if ($request->has('active_only') && $request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(fn ($q) => $q->where('nama', 'like', "%{$search}%")->orWhere('kode', 'like', "%{$search}%"));
        }

        $items = $query->orderBy('urutan')->orderBy('nama')->get();

        return response()->json([
            'status' => 'success',
            'data'   => $items,
        ]);
    }

    /**
     * Simpan kategori baru beserta template-nya.
     */
    public function kategoriStore(Request $request)
    {
        if ($deny = $this->denyReadOnlyRole($request, 'menambah kategori')) {
            return $deny;
        }

        $validator = Validator::make($request->all(), [
            'kode'     => 'required|string|max:30|unique:keuangan_kategoris,kode',
            'nama'     => 'required|string|max:100',
            'jenis'    => 'nullable|in:pendapatan,potongan',
            'template' => 'nullable|string',
            'urutan'   => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ], [
            'kode.required'  => 'Kode kategori wajib diisi.',
            'kode.unique'    => 'Kode kategori sudah digunakan.',
            'nama.required'  => 'Nama kategori wajib diisi.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $kategori = KeuanganKategori::create([
            'kode'       => Str::upper(trim($request->kode)),
            'nama'       => trim($request->nama),
            'jenis'      => $request->input('jenis', 'pendapatan'),
            'template'   => $request->filled('template') ? $request->template : KeuanganKategori::DEFAULT_TEMPLATE,
            'urutan'     => (int) $request->input('urutan', 0),
            'is_active'  => $request->boolean('is_active', true),
            'created_by' => $request->user()?->email,
            'updated_by' => $request->user()?->email,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => "Kategori {$kategori->nama} berhasil ditambahkan.",
            'data'    => $kategori,
        ], 201);
    }

    /**
     * Perbarui kategori notifikasi.
     */
    public function kategoriUpdate(Request $request, $id)
    {
        if ($deny = $this->denyReadOnlyRole($request, 'mengubah kategori')) {
            return $deny;
        }

        $kategori = KeuanganKategori::find($id);

        if (! $kategori) {
            return response()->json(['status' => 'error', 'message' => 'Kategori tidak ditemukan'], 404);
        }

        $validator = Validator::make($request->all(), [
            'kode'      => 'nullable|string|max:30|unique:keuangan_kategoris,kode,' . $kategori->id,
            'nama'      => 'nullable|string|max:100',
            'jenis'     => 'nullable|in:pendapatan,potongan',
            'template'  => 'nullable|string',
            'urutan'    => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $payload = ['updated_by' => $request->user()?->email];

        foreach (['nama', 'jenis', 'template'] as $field) {
            if ($request->has($field)) {
                $payload[$field] = $request->input($field);
            }
        }
        if ($request->has('kode')) {
            $payload['kode'] = Str::upper(trim((string) $request->input('kode')));
        }
        if ($request->has('urutan')) {
            $payload['urutan'] = (int) $request->input('urutan');
        }
        if ($request->has('is_active')) {
            $payload['is_active'] = $request->boolean('is_active');
        }

        $kategori->update($payload);

        return response()->json([
            'status'  => 'success',
            'message' => 'Kategori berhasil diperbarui.',
            'data'    => $kategori->fresh(),
        ]);
    }

    /**
     * Hapus kategori (ditolak jika masih dipakai data notifikasi).
     */
    public function kategoriDestroy($id)
    {
        $kategori = KeuanganKategori::find($id);

        if (! $kategori) {
            return response()->json(['status' => 'error', 'message' => 'Kategori tidak ditemukan'], 404);
        }

        if ($kategori->kode === 'REKAP') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kategori sistem REKAP tidak boleh dihapus.',
            ], 422);
        }

        $used = KeuanganNotifikasi::where('kategori_id', $kategori->id)->exists()
            || KeuanganNotifikasiDetail::where('kategori_id', $kategori->id)->exists();

        if ($used) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kategori masih digunakan pada data notifikasi. Nonaktifkan saja kategori ini.',
            ], 422);
        }

        $kategori->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Kategori berhasil dihapus.',
        ]);
    }

    /**
     * Ambil template aktif sebuah kategori.
     */
    public function kategoriTemplate($id)
    {
        $kategori = KeuanganKategori::find($id);

        if (! $kategori) {
            return response()->json(['status' => 'error', 'message' => 'Kategori tidak ditemukan'], 404);
        }

        return response()->json([
            'status' => 'success',
            'data'   => [
                'kategori'         => $kategori,
                'template'         => $kategori->template ?: KeuanganKategori::DEFAULT_TEMPLATE,
                'default_template' => KeuanganKategori::DEFAULT_TEMPLATE,
                'rekap_template'   => KeuanganNotifikasi::resolveRekapTemplate(),
                'can_edit'         => $this->userCanManageTemplate(request()->user()),
                'placeholders'     => $this->placeholders(),
            ],
        ]);
    }

    /**
     * Simpan template kategori.
     */
    public function kategoriTemplateUpdate(Request $request, $id)
    {
        if ($deny = $this->denyReadOnlyRole($request, 'mengubah template kategori')) {
            return $deny;
        }

        $kategori = KeuanganKategori::find($id);

        if (! $kategori) {
            return response()->json(['status' => 'error', 'message' => 'Kategori tidak ditemukan'], 404);
        }

        $validator = Validator::make($request->all(), [
            'template'       => 'required|string|min:10',
            'update_pending' => 'nullable|boolean',
        ], [
            'template.required' => 'Format template pesan tidak boleh kosong.',
            'template.min'      => 'Format template pesan terlalu pendek.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $newTemplate = trim($request->template);

        $kategori->update([
            'template'   => $newTemplate,
            'updated_by' => $request->user()?->email,
        ]);

        $updatedPendingCount = 0;

        if ($request->boolean('update_pending')) {
            $pendings = KeuanganNotifikasi::with(['kategori', 'details.kategori'])
                ->where('status', 'pending')
                ->where('kategori_id', $kategori->id)
                ->get();

            foreach ($pendings as $item) {
                $item->update(['pesan_notifikasi' => $item->buildDefaultMessage($newTemplate)]);
                $updatedPendingCount++;
            }
        }

        $msg = "Format template kategori {$kategori->nama} berhasil disimpan.";
        if ($updatedPendingCount > 0) {
            $msg .= " {$updatedPendingCount} pesan berstatus belum terkirim telah diperbarui.";
        }

        return response()->json([
            'status'                => 'success',
            'message'               => $msg,
            'updated_pending_count' => $updatedPendingCount,
            'template'              => $newTemplate,
        ]);
    }

    // =========================================================================
    // INPUT DATA (MANUAL / KOLEKTIF) & BLAST
    // =========================================================================

    /**
     * Tambah satu baris notifikasi (satu penerima, satu kategori).
     */
    public function storeManual(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'kategori_id'      => 'required|exists:keuangan_kategoris,id',
            'pegawai_id'       => 'nullable|exists:pegawais,id',
            'nama_penerima'    => 'required_without:pegawai_id|string|max:150',
            'nip_nik'          => 'nullable|string|max:50',
            'no_hp'            => 'nullable|string|max:30',
            'periode'          => 'required|date_format:Y-m',
            'nominal'          => 'required|numeric|min:0',
            'tanggal_transfer' => 'nullable|date',
            'keterangan'       => 'nullable|string',
        ], [
            'kategori_id.required' => 'Kategori wajib dipilih.',
            'periode.required'     => 'Periode wajib diisi (format YYYY-MM).',
            'periode.date_format'  => 'Format periode harus YYYY-MM.',
            'nominal.required'     => 'Nominal wajib diisi.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $kategori = KeuanganKategori::find($request->kategori_id);
        $contact  = $this->resolveContact($request->pegawai_id, $request->nama_penerima, $request->nip_nik, $request->no_hp);

        try {
            DB::beginTransaction();

            $blast = KeuanganBlast::create([
                'batch_id'       => $this->newBatchId(),
                'kategori_id'    => $kategori->id,
                'periode'        => $request->periode,
                'mode'           => 'kategori',
                'total_penerima' => 1,
                'created_by'     => $request->user()?->email,
            ]);

            $notif = $this->createNotifWithDetail($request, $kategori, $blast, $contact, (float) $request->nominal, $request->keterangan);

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => 'Data notifikasi berhasil ditambahkan.',
                'data'    => $notif->load(['kategori', 'details.kategori']),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menyimpan data: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tambah kolektif (banyak penerima sekaligus untuk satu kategori).
     */
    public function storeKolektif(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'kategori_id'            => 'required|exists:keuangan_kategoris,id',
            'periode'                => 'required|date_format:Y-m',
            'tanggal_transfer'       => 'nullable|date',
            'rows'                   => 'required|array|min:1',
            'rows.*.pegawai_id'      => 'nullable|exists:pegawais,id',
            'rows.*.nama_penerima'   => 'nullable|string|max:150',
            'rows.*.nip_nik'         => 'nullable|string|max:50',
            'rows.*.no_hp'           => 'nullable|string|max:30',
            'rows.*.nominal'         => 'required|numeric|min:0',
            'rows.*.keterangan'      => 'nullable|string',
        ], [
            'rows.required'        => 'Minimal satu penerima harus diisi.',
            'rows.*.nominal.required' => 'Nominal setiap penerima wajib diisi.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $kategori = KeuanganKategori::find($request->kategori_id);

        try {
            DB::beginTransaction();

            $blast = KeuanganBlast::create([
                'batch_id'       => $this->newBatchId(),
                'kategori_id'    => $kategori->id,
                'periode'        => $request->periode,
                'mode'           => 'kategori',
                'total_penerima' => count($request->rows),
                'created_by'     => $request->user()?->email,
            ]);

            $created = [];

            foreach ($request->rows as $row) {
                $contact = $this->resolveContact(
                    $row['pegawai_id'] ?? null,
                    $row['nama_penerima'] ?? null,
                    $row['nip_nik'] ?? null,
                    $row['no_hp'] ?? null
                );

                if (! $contact['nama_penerima']) {
                    continue;
                }

                $created[] = $this->createNotifWithDetail(
                    $request,
                    $kategori,
                    $blast,
                    $contact,
                    (float) $row['nominal'],
                    $row['keterangan'] ?? null
                );
            }

            $blast->update(['total_penerima' => count($created)]);

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => count($created) . ' data notifikasi berhasil ditambahkan.',
                'count'   => count($created),
                'blast'   => $blast,
                'data'    => collect($created)->map(fn ($n) => $n->load(['kategori', 'details.kategori'])),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menyimpan data kolektif: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Daftar penerima rekap untuk periode tertentu (siap dikirim via WA dari frontend).
     */
    public function recapPenerima(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'periode' => 'required|date_format:Y-m',
        ], [
            'periode.required'    => 'Periode rekap wajib diisi.',
            'periode.date_format' => 'Format periode harus YYYY-MM.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $periode = $request->periode;

        $details = KeuanganNotifikasiDetail::with(['kategori', 'notifikasi'])
            ->whereHas('notifikasi', fn ($q) => $q->where('periode', $periode))
            ->get();

        $grouped = $details->groupBy(fn ($d) => $d->notifikasi?->nip_nik ?: ($d->notifikasi?->nama_penerima ?? '-'));

        $result = [];

        foreach ($grouped as $key => $rows) {
            $first = $rows->first()?->notifikasi;
            if (! $first) {
                continue;
            }

            $pendapatan = $rows->filter(fn ($d) => ($d->kategori?->jenis ?? 'pendapatan') !== 'potongan')->sum('nominal');
            $potongan   = $rows->filter(fn ($d) => ($d->kategori?->jenis ?? 'pendapatan') === 'potongan')->sum('nominal');

            $result[] = [
                'nip_nik'          => $first->nip_nik,
                'nama_penerima'    => $first->nama_penerima,
                'no_hp'            => $rows->first(fn ($d) => filled($d->notifikasi?->no_hp))?->notifikasi?->no_hp ?? $first->no_hp,
                'email'            => $first->email,
                'periode'          => $periode,
                'total_pendapatan' => (float) $pendapatan,
                'total_potongan'   => (float) $potongan,
                'total_bersih'     => (float) $pendapatan - (float) $potongan,
                'jumlah_item'      => $rows->count(),
                'details'          => $rows->map(fn ($d) => [
                    'kategori_id'   => $d->kategori_id,
                    'kategori_nama' => $d->kategori?->nama,
                    'jenis'         => $d->kategori?->jenis ?? 'pendapatan',
                    'label'         => $d->label,
                    'nominal'       => (float) $d->nominal,
                ])->values(),
                'pesan_rekap'      => KeuanganNotifikasi::renderRekapMessage(
                    (string) $first->nama_penerima,
                    $first->nip_nik,
                    $periode,
                    $rows
                ),
            ];
        }

        usort($result, fn ($a, $b) => strcmp((string) $a['nama_penerima'], (string) $b['nama_penerima']));

        return response()->json([
            'status' => 'success',
            'data'   => [
                'periode'    => $periode,
                'total'      => count($result),
                'penerima'   => $result,
                'template'   => KeuanganNotifikasi::resolveRekapTemplate(),
            ],
        ]);
    }

    /**
     * Simpan antrean blast rekap untuk periode tertentu (opsional, agar muncul di daftar notifikasi).
     */
    public function storeRekap(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'periode' => 'required|date_format:Y-m',
            'penerima' => 'nullable|array',
            'penerima.*.nip_nik' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $recapResponse = $this->recapPenerima($request);
        $recap = $recapResponse->getData(true)['data']['penerima'] ?? [];

        $filterNips = collect($request->input('penerima', []))->pluck('nip_nik')->filter()->values();

        if ($filterNips->isNotEmpty()) {
            $recap = array_values(array_filter($recap, fn ($r) => $filterNips->contains($r['nip_nik'])));
        }

        if (count($recap) === 0) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Tidak ada data rekap untuk periode tersebut.',
            ], 422);
        }

        try {
            DB::beginTransaction();

            $kategoriRekap = KeuanganKategori::firstOrCreate(
                ['kode' => 'REKAP'],
                [
                    'nama'     => 'Rekap Bulanan',
                    'jenis'    => 'pendapatan',
                    'template' => KeuanganNotifikasi::REKAP_TEMPLATE,
                    'is_active' => false,
                ]
            );

            $blast = KeuanganBlast::create([
                'batch_id'       => $this->newBatchId(),
                'kategori_id'    => $kategoriRekap->id,
                'periode'        => $request->periode,
                'mode'           => 'rekap',
                'total_penerima' => count($recap),
                'created_by'     => $request->user()?->email,
            ]);

            $created = [];

            foreach ($recap as $row) {
                $notif = KeuanganNotifikasi::create([
                    'batch_id'          => $blast->batch_id,
                    'blast_id'          => $blast->id,
                    'kategori_id'       => $kategoriRekap->id,
                    'periode'           => $request->periode,
                    'jenis'             => 'rekap',
                    'satuan_kerja_kode' => $request->user()?->pegawai?->satuan_kerja_kode ?? $request->user()?->satuan_kerja_kode,
                    'nama_penerima'     => $row['nama_penerima'],
                    'nip_nik'           => $row['nip_nik'],
                    'no_hp'             => $row['no_hp'],
                    'email'             => $row['email'],
                    'perihal'           => 'Rekap Pendapatan ' . $request->periode,
                    'nominal'           => $row['total_bersih'],
                    'tanggal_transfer'  => now()->toDateString(),
                    'pesan_notifikasi'  => $row['pesan_rekap'],
                    'status'            => 'pending',
                    'created_by'        => $request->user()?->email,
                    'updated_by'        => $request->user()?->email,
                ]);

                $created[] = $notif;
            }

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => count($created) . ' data rekap berhasil disiapkan untuk pengiriman.',
                'count'   => count($created),
                'blast'   => $blast,
                'data'    => $created,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menyiapkan data rekap: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Unduh file template Excel untuk import data notifikasi pembayaran keuangan.
     */
    public function downloadTemplate()
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Template Notifikasi Keuangan');

        $headers = [
            'nama_penerima',
            'nip_nik',
            'no_hp',
            'email',
            'kategori',
            'perihal',
            'nominal',
            'nama_bank',
            'no_rekening',
            'periode',
            'tanggal_transfer',
            'keterangan',
        ];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col . '1', $header);
            $sheet->getStyle($col . '1')->getFont()->setBold(true);
            $sheet->getStyle($col . '1')->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setARGB('FFD9E1F2'); // Soft professional blue
            $sheet->getStyle($col . '1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $col++;
        }

        $periode = date('Y-m');
        $sampleRows = [
            [
                'Ahmad Fauzi, S.Stat.',
                '199001012014031001',
                '081234567890',
                'ahmad.fauzi@bps.go.id',
                'GAJI',
                'Gaji Bulan ' . $periode,
                1850000,
                'BRI',
                '0123-01-000123-50-1',
                $periode,
                date('Y-m-d'),
                'Pembayaran honor bersih telah dipotong pajak PPh 21',
            ],
            [
                'Ahmad Fauzi, S.Stat.',
                '199001012014031001',
                '081234567890',
                'ahmad.fauzi@bps.go.id',
                'UANG_MAKAN',
                'Uang Makan Bulan ' . $periode,
                450000,
                'BRI',
                '0123-01-000123-50-1',
                $periode,
                date('Y-m-d'),
                '20 hari kerja',
            ],
            [
                'Ahmad Fauzi, S.Stat.',
                '199001012014031001',
                '081234567890',
                'ahmad.fauzi@bps.go.id',
                'POTONGAN',
                'Potongan Pajak PPh 21',
                75000,
                'BRI',
                '0123-01-000123-50-1',
                $periode,
                date('Y-m-d'),
                'Potongan PPh 21',
            ],
        ];

        $rowIdx = 2;
        foreach ($sampleRows as $row) {
            $col = 'A';
            foreach ($row as $val) {
                // Set text explicitly for NIP, Phone, Account number, and periode
                if (in_array($col, ['B', 'C', 'H', 'J'])) {
                    $sheet->setCellValueExplicit($col . $rowIdx, (string) $val, \PhpOffice\PhpSpreadsheet\Cell\DataType::TYPE_STRING);
                } else {
                    $sheet->setCellValue($col . $rowIdx, $val);
                }
                $col++;
            }
            $rowIdx++;
        }

        foreach (range('A', 'L') as $colId) {
            $sheet->getColumnDimension($colId)->setAutoSize(true);
        }

        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'template_keuangan_notif_');
        $writer->save($tempFile);

        return response()->download($tempFile, 'Template_Import_Notifikasi_Keuangan.xlsx')->deleteFileAfterSend(true);
    }

    /**
     * Import data notifikasi dari file Excel.
     */
    public function import(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'file'        => 'required|file|mimes:xlsx,xls,csv|max:10240',
            'kategori_id' => 'nullable|exists:keuangan_kategoris,id',
        ], [
            'file.required' => 'File Excel wajib diunggah.',
            'file.mimes'    => 'Format file harus berupa .xlsx, .xls, atau .csv.',
            'file.max'      => 'Ukuran file maksimal 10MB.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        try {
            DB::beginTransaction();
            $userSatker = $request->user()?->pegawai?->satuan_kerja_kode ?? $request->user()?->satuan_kerja_kode;
            $kategoriDefault = $request->filled('kategori_id')
                ? KeuanganKategori::find($request->kategori_id)
                : null;

            $import = new KeuanganNotifikasiImport(
                $request->user()?->email,
                $userSatker,
                $kategoriDefault
            );
            Excel::import($import, $request->file('file'));

            if (count($import->errors) > 0) {
                DB::rollBack();
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal mengimpor data notifikasi keuangan. Terdapat kesalahan validasi.',
                    'errors'  => $import->errors,
                ], 422);
            }

            DB::commit();

            $msg = "Import berhasil. {$import->importedCount} data penerima notifikasi telah ditambahkan.";
            if ($import->autoFilledPhoneCount > 0) {
                $msg .= " ({$import->autoFilledPhoneCount} nomor HP berhasil otomatis diambil dari data Pegawai / Mitra).";
            }

            return response()->json([
                'status'                  => 'success',
                'message'                 => $msg,
                'count'                   => $import->importedCount,
                'auto_filled_phone_count' => $import->autoFilledPhoneCount,
                'batch_id'                => $import->batchId,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status'  => 'error',
                'message' => 'Terjadi kesalahan saat mengimpor data: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ambil template global (fallback) dan perizinan user.
     */
    public function getTemplateSetting(Request $request)
    {
        $configVal = Config::where('key', 'KEUANGAN_NOTIFIKASI_TEMPLATE')->value('value');
        $activeTemplate = '';
        if (is_array($configVal) && isset($configVal['template'])) {
            $activeTemplate = $configVal['template'];
        } elseif (is_string($configVal) && trim($configVal) !== '') {
            $activeTemplate = $configVal;
        } else {
            $activeTemplate = KeuanganNotifikasi::DEFAULT_TEMPLATE;
        }

        $roles = $request->user() ? $request->user()->getRoleNames()->toArray() : [];

        return response()->json([
            'status' => 'success',
            'data'   => [
                'template'         => $activeTemplate,
                'default_template' => KeuanganNotifikasi::DEFAULT_TEMPLATE,
                'rekap_template'   => KeuanganNotifikasi::resolveRekapTemplate(),
                'can_edit'         => $this->userCanManageTemplate($request->user()),
                'user_roles'       => $roles,
                'placeholders'     => $this->placeholders(),
            ],
        ]);
    }

    /**
     * Simpan perubahan template global (fallback untuk data lama).
     */
    public function updateTemplateSetting(Request $request)
    {
        if ($deny = $this->denyReadOnlyRole($request, 'mengubah format template pesan')) {
            return $deny;
        }

        $validator = Validator::make($request->all(), [
            'template'       => 'required|string|min:10',
            'update_pending' => 'nullable|boolean',
        ], [
            'template.required' => 'Format template pesan tidak boleh kosong.',
            'template.min'      => 'Format template pesan terlalu pendek.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $newTemplate = trim($request->template);

        Config::updateOrCreate(
            ['key' => 'KEUANGAN_NOTIFIKASI_TEMPLATE'],
            [
                'value'       => $newTemplate,
                'description' => 'Format template pesan notifikasi WhatsApp pembayaran keuangan (fallback)',
            ]
        );

        $updatedPendingCount = 0;
        if ($request->boolean('update_pending')) {
            $pendings = KeuanganNotifikasi::with(['kategori', 'details.kategori'])
                ->where('status', 'pending')
                ->whereNull('kategori_id')
                ->get();

            foreach ($pendings as $item) {
                $item->update(['pesan_notifikasi' => $item->buildDefaultMessage($newTemplate)]);
                $updatedPendingCount++;
            }
        }

        $msg = 'Format template pesan notifikasi berhasil disimpan.';
        if ($updatedPendingCount > 0) {
            $msg .= " {$updatedPendingCount} pesan berstatus belum terkirim telah diperbarui dengan format baru.";
        }

        return response()->json([
            'status'                => 'success',
            'message'               => $msg,
            'updated_pending_count' => $updatedPendingCount,
            'template'              => $newTemplate,
        ]);
    }

    /**
     * Sinkronisasi nomor HP yang masih kosong dari Master Pegawai dan Mitra.
     */
    public function syncContacts(Request $request)
    {
        $emptyHpItems = KeuanganNotifikasi::whereNull('no_hp')->orWhere('no_hp', '')->get();
        $updatedCount = 0;

        foreach ($emptyHpItems as $item) {
            $phone = null;
            $nip = $item->nip_nik;
            $nama = $item->nama_penerima;

            // 1. Cek Pegawai
            $pegawai = null;
            if ($nip) {
                $pegawai = Pegawai::where('nip_baru', $nip)->orWhere('nip_lama', $nip)->first();
            }
            if (!$pegawai && $nama) {
                $pegawai = Pegawai::where('nama', $nama)->orWhere('nama_gelar', $nama)->first();
            }

            if ($pegawai && !empty($pegawai->nomor_hp)) {
                $phone = trim($pegawai->nomor_hp);
            }

            // 2. Cek Mitra jika belum ketemu
            if (!$phone) {
                $mitra = null;
                if ($nip) {
                    $mitra = Mitra::where('nik_nip', $nip)->first();
                }
                if (!$mitra && $nama) {
                    $mitra = Mitra::where('nama', $nama)->first();
                }
                if ($mitra && !empty($mitra->nomor_hp)) {
                    $phone = trim($mitra->nomor_hp);
                }
            }

            if ($phone) {
                $item->update([
                    'no_hp'      => $phone,
                    'updated_by' => $request->user()?->email,
                ]);
                $updatedCount++;
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => "Berhasil menyinkronkan {$updatedCount} nomor HP dari data Master Pegawai & Mitra.",
            'count'   => $updatedCount,
        ]);
    }

    /**
     * Kirim notifikasi tunggal (per baris).
     */
    public function send(Request $request, $id)
    {
        $notif = KeuanganNotifikasi::find($id);

        if (! $notif) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data notifikasi tidak ditemukan',
            ], 404);
        }

        $status = in_array($request->input('status'), ['terkirim', 'gagal', 'pending']) ? $request->input('status') : 'terkirim';
        $responseLog = $request->input('response_log');
        if (is_array($responseLog)) {
            $responseLog = json_encode($responseLog);
        }

        $notif->update([
            'status'       => $status,
            'dikirim_pada' => $status === 'terkirim' ? now() : $notif->dikirim_pada,
            'dikirim_oleh' => $request->user()?->email,
            'response_log' => $responseLog !== null ? (string) $responseLog : $notif->response_log,
            'updated_by'   => $request->user()?->email,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => "Notifikasi untuk {$notif->nama_penerima} berhasil ditandai sebagai {$status}.",
            'data'    => $notif->fresh(),
        ]);
    }

    /**
     * Kirim notifikasi secara massal (batch / select all).
     */
    public function sendBatch(Request $request)
    {
        if ($request->has('results') && is_array($request->results) && count($request->results) > 0) {
            $updatedCount = 0;
            foreach ($request->results as $res) {
                $id = $res['id'] ?? null;
                if (! $id) continue;
                $status = in_array($res['status'] ?? '', ['terkirim', 'gagal', 'pending']) ? $res['status'] : 'terkirim';
                $log = $res['response_log'] ?? null;
                if (is_array($log)) $log = json_encode($log);

                KeuanganNotifikasi::where('id', $id)->update([
                    'status'       => $status,
                    'dikirim_pada' => $status === 'terkirim' ? now() : null,
                    'dikirim_oleh' => $request->user()?->email,
                    'response_log' => $log !== null ? (string) $log : null,
                    'updated_by'   => $request->user()?->email,
                ]);
                $updatedCount++;
            }

            return response()->json([
                'status'  => 'success',
                'message' => "Berhasil memperbarui status {$updatedCount} data notifikasi keuangan.",
                'count'   => $updatedCount,
            ]);
        }

        $validator = Validator::make($request->all(), [
            'ids'   => 'required|array|min:1',
            'ids.*' => 'integer|exists:keuangan_notifikasis,id',
        ], [
            'ids.required' => 'Pilih minimal satu baris data notifikasi untuk dikirim.',
            'ids.min'      => 'Pilih minimal satu baris data notifikasi untuk dikirim.',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $ids = $request->ids;
        $updatedCount = KeuanganNotifikasi::whereIn('id', $ids)->update([
            'status'       => 'terkirim',
            'dikirim_pada' => now(),
            'dikirim_oleh' => $request->user()?->email,
            'updated_by'   => $request->user()?->email,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => "Berhasil menandai {$updatedCount} notifikasi keuangan terkirim.",
            'count'   => $updatedCount,
        ]);
    }

    /**
     * Hapus data notifikasi tunggal.
     */
    public function destroy($id)
    {
        $notif = KeuanganNotifikasi::find($id);

        if (! $notif) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $notif->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data notifikasi berhasil dihapus',
        ]);
    }

    /**
     * Hapus data notifikasi secara massal.
     */
    public function destroyBatch(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'ids'   => 'required|array|min:1',
            'ids.*' => 'integer|exists:keuangan_notifikasis,id',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator);
        }

        $count = KeuanganNotifikasi::whereIn('id', $request->ids)->delete();

        return response()->json([
            'status'  => 'success',
            'message' => "Berhasil menghapus {$count} data notifikasi.",
            'count'   => $count,
        ]);
    }

    // =========================================================================
    // HELPER
    // =========================================================================

    protected function createNotifWithDetail(
        Request $request,
        KeuanganKategori $kategori,
        KeuanganBlast $blast,
        array $contact,
        float $nominal,
        ?string $keterangan
    ): KeuanganNotifikasi {
        $periode = $request->input('periode');
        $tanggal = $request->input('tanggal_transfer') ?: now()->toDateString();

        $notif = KeuanganNotifikasi::create([
            'batch_id'          => $blast->batch_id,
            'blast_id'          => $blast->id,
            'kategori_id'       => $kategori->id,
            'periode'           => $periode,
            'jenis'             => 'manual',
            'satuan_kerja_kode' => $request->user()?->pegawai?->satuan_kerja_kode ?? $request->user()?->satuan_kerja_kode,
            'nama_penerima'     => $contact['nama_penerima'],
            'nip_nik'           => $contact['nip_nik'],
            'no_hp'             => $contact['no_hp'],
            'email'             => $contact['email'],
            'perihal'           => $kategori->nama . ' ' . $periode,
            'nominal'           => $nominal,
            'nama_bank'         => $contact['nama_bank'],
            'no_rekening'       => $contact['no_rekening'],
            'tanggal_transfer'  => $tanggal,
            'keterangan'        => $keterangan,
            'status'            => 'pending',
            'created_by'        => $request->user()?->email,
            'updated_by'        => $request->user()?->email,
        ]);

        KeuanganNotifikasiDetail::create([
            'keuangan_notifikasi_id' => $notif->id,
            'kategori_id'            => $kategori->id,
            'label'                  => $kategori->nama,
            'nominal'                => $nominal,
            'keterangan'             => $keterangan,
        ]);

        $notif->load(['kategori', 'details.kategori']);
        $notif->update(['pesan_notifikasi' => $notif->buildDefaultMessage()]);

        return $notif;
    }

    protected function resolveContact($pegawaiId, ?string $nama, ?string $nip, ?string $noHp): array
    {
        $contact = [
            'nama_penerima' => $nama ? trim($nama) : null,
            'nip_nik'       => $nip ? trim($nip) : null,
            'no_hp'         => $noHp ? trim($noHp) : null,
            'email'         => null,
            'nama_bank'     => null,
            'no_rekening'   => null,
        ];

        if ($pegawaiId) {
            $pegawai = Pegawai::find($pegawaiId);
            if ($pegawai) {
                $contact['nama_penerima'] = $pegawai->nama_gelar ?: $pegawai->nama;
                $contact['nip_nik']       = $pegawai->nip_baru ?: $pegawai->nip_lama ?: $contact['nip_nik'];
                $contact['no_hp']         = $contact['no_hp'] ?: $pegawai->nomor_hp;
                $contact['email']         = $pegawai->email_bps ?: $pegawai->email_personal;
            }
        }

        if (! $contact['no_hp'] && $contact['nip_nik']) {
            $mitra = Mitra::where('nik_nip', $contact['nip_nik'])->first();
            if ($mitra) {
                $contact['no_hp'] = $mitra->nomor_hp;
            }
        }

        if ($contact['nip_nik']) {
            $bank = BankAccount::where('nip_baru', $contact['nip_nik'])
                ->orWhere('nik_nip', $contact['nip_nik'])
                ->first();
            if ($bank) {
                $contact['nama_bank']   = $bank->nama_bank;
                $contact['no_rekening'] = $bank->no_rekening;
            }
        }

        return $contact;
    }

    protected function newBatchId(): string
    {
        return 'BLAST-' . date('Ymd-His') . '-' . Str::upper(Str::random(4));
    }

    protected function placeholders(): array
    {
        return [
            ['tag' => '{nama}', 'desc' => 'Nama lengkap penerima'],
            ['tag' => '{nip}', 'desc' => 'NIP atau NIK penerima'],
            ['tag' => '{kategori}', 'desc' => 'Nama kategori'],
            ['tag' => '{periode}', 'desc' => 'Periode (contoh: November 2026)'],
            ['tag' => '{perihal}', 'desc' => 'Perihal / Uraian pembayaran'],
            ['tag' => '{nominal}', 'desc' => 'Nominal transfer (Rp)'],
            ['tag' => '{bank}', 'desc' => 'Nama bank tujuan'],
            ['tag' => '{rekening}', 'desc' => 'Nomor rekening tujuan'],
            ['tag' => '{tanggal}', 'desc' => 'Tanggal transfer'],
            ['tag' => '{rincian}', 'desc' => 'Rincian pendapatan & potongan (multi-baris)'],
            ['tag' => '{daftar_pendapatan}', 'desc' => 'Daftar pendapatan (multi-baris)'],
            ['tag' => '{daftar_potongan}', 'desc' => 'Daftar potongan (multi-baris)'],
            ['tag' => '{total_pendapatan}', 'desc' => 'Total pendapatan'],
            ['tag' => '{total_potongan}', 'desc' => 'Total potongan'],
            ['tag' => '{total_bersih}', 'desc' => 'Total bersih diterima'],
            ['tag' => '{keterangan}', 'desc' => 'Catatan / keterangan'],
        ];
    }

    protected function userCanManageTemplate($user): bool
    {
        if (! $user) {
            return false;
        }

        $roles = $user->getRoleNames()->toArray();

        $isSuperAdmin = $user->hasRole('general-superadmin')
            || $user->hasRole('Super Admin')
            || collect($roles)->contains(fn ($r) => str_ends_with($r, 'superadmin'));

        $isSupervisor = collect($roles)->contains(fn ($r) => $r === 'keuangan-supervisor' || str_ends_with($r, '-supervisor'));

        $isAllowed = $isSuperAdmin || collect($roles)->contains(fn ($r) => in_array($r, [
            'keuangan-operator-notifikasi',
            'keuangan-superadmin',
            'keuangan-admin',
            'general-admin',
            'admin',
            'perjadin-operator-keuangan',
        ]) || str_ends_with($r, '-admin'));

        return $isAllowed && ! $isSupervisor;
    }

    protected function denyReadOnlyRole(Request $request, string $action)
    {
        if ($this->userCanManageTemplate($request->user())) {
            return null;
        }

        return response()->json([
            'status'  => 'error',
            'message' => "Anda tidak memiliki hak akses untuk {$action}. Role supervisor hanya dapat melihat (read-only).",
        ], 403);
    }

    protected function validationError($validator)
    {
        return response()->json([
            'status'  => 'error',
            'message' => 'Validasi gagal',
            'errors'  => $validator->errors(),
        ], 422);
    }
}
