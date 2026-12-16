<?php

namespace App\Http\Controllers\BMN;

use App\Http\Controllers\Controller;
use App\Imports\BmnPengajuanImport;
use App\Models\BmnBarang;
use App\Models\BmnPengajuan;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class BmnPengajuanController extends Controller
{
    /**
     * Resolusi cakupan hak akses Satuan Kerja pengguna.
     * Superadmin & BPS Provinsi (1800) dapat memantau seluruh Satker.
     * Operator Kab/Kota terkunci otomatis ke Satker masing-masing.
     */
    protected function resolveSatkerScope(Request $request): array
    {
        $user = $request->user();
        $isSuperadmin = RoleGroups::hasGroup($user, 'superadmin');
        $userSatker = $user?->pegawai?->satuan_kerja_kode ?? $user?->satuan_kerja_kode;
        $isProvinsi = $isSuperadmin || $userSatker === '1800' || empty($userSatker);

        $effectiveSatker = null;
        $canFilter = $isSuperadmin || $isProvinsi;

        if ($canFilter) {
            $effectiveSatker = $request->filled('satuan_kerja_kode') ? $request->satuan_kerja_kode : null;
        } else {
            $effectiveSatker = $userSatker;
        }

        return [
            'is_superadmin'    => $isSuperadmin,
            'user_satker'      => $userSatker,
            'is_provinsi'      => $isProvinsi,
            'can_filter'       => $canFilter,
            'effective_satker' => $effectiveSatker,
        ];
    }

    /**
     * Daftar pengajuan BMN (Peminjaman, Penyerahan BAST, Pemeliharaan, Pengadaan).
     */
    public function index(Request $request)
    {
        $query = BmnPengajuan::with(['barang', 'satuanKerja', 'pemohonPegawai']);
        $scope = $this->resolveSatkerScope($request);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('jenis_pengajuan')) {
            $query->where('jenis_pengajuan', $request->jenis_pengajuan);
        }

        if ($request->filled('kategori')) {
            $query->where('kategori', $request->kategori);
        }

        // Scope Satker otomatis jika pengguna bukan superadmin/provinsi
        if ($scope['effective_satker']) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('nomor_pengajuan', 'like', "%{$search}%")
                  ->orWhere('nama_barang', 'like', "%{$search}%")
                  ->orWhere('pemohon_nama', 'like', "%{$search}%")
                  ->orWhere('keperluan', 'like', "%{$search}%")
                  ->orWhere('merk_tipe', 'like', "%{$search}%");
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
     * Ringkasan metrik status pengajuan BMN.
     */
    public function summary(Request $request)
    {
        $base = BmnPengajuan::query();
        $scope = $this->resolveSatkerScope($request);

        if ($scope['effective_satker']) {
            $base->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        return response()->json([
            'status' => 'success',
            'data'   => [
                'total'                => (clone $base)->count(),
                'draf'                 => (clone $base)->where('status', 'draf')->count(),
                'menunggu_persetujuan' => (clone $base)->where('status', 'menunggu_persetujuan')->count(),
                'disetujui'            => (clone $base)->where('status', 'disetujui')->count(),
                'ditolak'              => (clone $base)->where('status', 'ditolak')->count(),
                'selesai'              => (clone $base)->where('status', 'selesai')->count(),
                'meta'                 => [
                    'user_satker'       => $scope['user_satker'],
                    'is_provinsi'       => $scope['is_provinsi'],
                    'can_filter_satker' => $scope['can_filter'],
                ],
            ],
        ]);
    }

    /**
     * Buat permohonan / pengajuan BMN baru.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'kategori'          => 'required|in:tik,non_tik',
            'jenis_pengajuan'   => 'required|in:peminjaman,penyerahan,pemeliharaan,pengadaan_baru',
            'bmn_barang_id'     => 'nullable|exists:bmn_barangs,id',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'nama_barang'       => 'required|string|max:255',
            'jenis_bmn'         => 'nullable|string|max:100',
            'merk_tipe'         => 'nullable|string|max:150',
            'jumlah'            => 'nullable|integer|min:1',
            'pemohon_nama'      => 'required|string|max:150',
            'pemohon_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
            'pemohon_email'     => 'nullable|email|max:100',
            'keperluan'         => 'required|string',
            'tanggal_mulai'     => 'nullable|date',
            'tanggal_selesai'   => 'nullable|date|after_or_equal:tanggal_mulai',
            'status'            => 'nullable|in:draf,menunggu_persetujuan',
            'file_lampiran'     => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi data pengajuan BMN gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        $scope = $this->resolveSatkerScope($request);
        if (! $scope['can_filter'] && $scope['user_satker']) {
            $data['satuan_kerja_kode'] = $scope['user_satker'];
        }

        // Generate Nomor Pengajuan otomatis
        $tahun = date('Y');
        $bulan = date('m');
        $count = BmnPengajuan::whereYear('created_at', $tahun)->count() + 1;
        $nomorUrut = str_pad($count, 4, '0', STR_PAD_LEFT);
        $data['nomor_pengajuan'] = "BMN/{$tahun}/{$bulan}/{$nomorUrut}";

        if ($request->hasFile('file_lampiran')) {
            $file = $request->file('file_lampiran');
            $satkerKode = $data['satuan_kerja_kode'] ?? ($request->user()?->satuan_kerja_kode ?? '0000');
            $data['file_lampiran'] = app(\App\Services\UploaderStorageService::class)->upload(
                $file,
                'bmn/pengajuan',
                $satkerKode,
                $tahun,
                'pengajuan-'.time().'-'.$file->getClientOriginalName()
            );
        }

        if (! isset($data['status'])) {
            $data['status'] = 'menunggu_persetujuan';
        }

        $data['created_by'] = $request->user()?->email;
        $data['updated_by'] = $request->user()?->email;

        // Jika bmn_barang_id terisi, selaraskan nama_barang, merk, dan kategori jika kosong
        if (! empty($data['bmn_barang_id'])) {
            $barang = BmnBarang::find($data['bmn_barang_id']);
            if ($barang) {
                $data['kategori']  = $barang->kategori;
                $data['jenis_bmn'] = $data['jenis_bmn'] ?: $barang->jenis_bmn;
                $data['merk_tipe'] = $data['merk_tipe'] ?: ($barang->merk . ($barang->tipe ? " {$barang->tipe}" : ''));
            }
        }

        $pengajuan = BmnPengajuan::create($data);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil diajukan',
            'data'    => $pengajuan->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ], 201);
    }

    /**
     * Detail pengajuan BMN.
     */
    public function show($id)
    {
        $pengajuan = BmnPengajuan::with(['barang', 'satuanKerja', 'pemohonPegawai'])->find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $pengajuan,
        ]);
    }

    /**
     * Perbarui pengajuan BMN (jika masih draf atau menunggu persetujuan).
     */
    public function update(Request $request, $id)
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'kategori'          => 'sometimes|required|in:tik,non_tik',
            'jenis_pengajuan'   => 'sometimes|required|in:peminjaman,penyerahan,pemeliharaan,pengadaan_baru',
            'bmn_barang_id'     => 'nullable|exists:bmn_barangs,id',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'nama_barang'       => 'sometimes|required|string|max:255',
            'jenis_bmn'         => 'nullable|string|max:100',
            'merk_tipe'         => 'nullable|string|max:150',
            'jumlah'            => 'nullable|integer|min:1',
            'pemohon_nama'      => 'sometimes|required|string|max:150',
            'pemohon_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
            'pemohon_email'     => 'nullable|email|max:100',
            'keperluan'         => 'sometimes|required|string',
            'tanggal_mulai'     => 'nullable|date',
            'tanggal_selesai'   => 'nullable|date|after_or_equal:tanggal_mulai',
            'status'            => 'nullable|in:draf,menunggu_persetujuan',
            'file_lampiran'     => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi data pengajuan BMN gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        if ($request->hasFile('file_lampiran')) {
            $uploader = app(\App\Services\UploaderStorageService::class);
            if ($pengajuan->file_lampiran) {
                $uploader->delete($pengajuan->file_lampiran);
            }
            $file = $request->file('file_lampiran');
            $satkerKode = $data['satuan_kerja_kode'] ?? $pengajuan->satuan_kerja_kode ?? '0000';
            $data['file_lampiran'] = $uploader->upload(
                $file,
                'bmn/pengajuan',
                $satkerKode,
                date('Y'),
                'pengajuan-'.time().'-'.$file->getClientOriginalName()
            );
        }

        $data['updated_by'] = $request->user()?->email;

        $pengajuan->update($data);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil diperbarui',
            'data'    => $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ]);
    }

    /**
     * Setujui pengajuan BMN oleh Administrator.
     */
    public function approve(Request $request, $id)
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'catatan_admin' => 'nullable|string',
            'bast_nomor'    => 'nullable|string|max:150',
            'bast_file'     => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $updateData = [
            'status'         => 'disetujui',
            'catatan_admin'  => $request->input('catatan_admin', $pengajuan->catatan_admin),
            'disetujui_oleh' => $request->user()?->email ?: 'admin',
            'disetujui_pada' => now(),
            'updated_by'     => $request->user()?->email,
        ];

        // Jika ada unggahan BAST saat approval
        if ($request->hasFile('bast_file')) {
            $file = $request->file('bast_file');
            $satkerKode = $pengajuan->satuan_kerja_kode ?? '0000';
            $updateData['bast_file'] = app(\App\Services\UploaderStorageService::class)->upload(
                $file,
                'bmn/bast',
                $satkerKode,
                date('Y'),
                'bast-'.time().'-'.$file->getClientOriginalName()
            );
        }

        $pengajuan->update($updateData);

        // Jika pengajuan terkait aset spesifik dan jenisnya penyerahan / alih status pemegang
        if ($pengajuan->bmn_barang_id) {
            $barang = BmnBarang::find($pengajuan->bmn_barang_id);
            if ($barang) {
                if ($pengajuan->jenis_pengajuan === 'peminjaman') {
                    $barang->status_penggunaan = 'Sedang Dipinjam (' . $pengajuan->pemohon_nama . ')';
                    $barang->nama_pengguna    = $pengajuan->pemohon_nama;
                    $barang->pegawai_nip_baru = $pengajuan->pemohon_nip_baru;
                    $barang->save();
                } elseif ($pengajuan->jenis_pengajuan === 'penyerahan') {
                    $barang->status_penggunaan = 'Digunakan Sendiri untuk Operasional';
                    $barang->nama_pengguna    = $pengajuan->pemohon_nama;
                    $barang->pegawai_nip_baru = $pengajuan->pemohon_nip_baru;
                    if ($request->filled('bast_nomor')) {
                        $barang->bast_nomor = $request->bast_nomor;
                    }
                    if (isset($updateData['bast_file'])) {
                        $barang->bast_file = $updateData['bast_file'];
                    }
                    $barang->save();
                } elseif ($pengajuan->jenis_pengajuan === 'pemeliharaan') {
                    $barang->status_penggunaan = 'Dalam Proses Pemeliharaan / Perbaikan';
                    $barang->save();
                }
            }
        } elseif ($pengajuan->jenis_pengajuan === 'pengadaan_baru') {
            // Pengadaan Baru yang disetujui otomatis didaftarkan sebagai aset inventaris resmi
            $lastNup = BmnBarang::where('satuan_kerja_kode', $pengajuan->satuan_kerja_kode)
                ->where('kategori', $pengajuan->kategori)
                ->count() + 1;
            $nup = str_pad((string) $lastNup, 4, '0', STR_PAD_LEFT);
            $kodeBarang = $pengajuan->kategori === 'tik' ? '3.10.01.02.001' : '3.10.02.03.001';

            $newBarang = BmnBarang::create([
                'kategori'          => $pengajuan->kategori,
                'jenis_bmn'         => $pengajuan->jenis_bmn ?: ($pengajuan->kategori === 'tik' ? 'Laptop' : 'Camera'),
                'satuan_kerja_kode' => $pengajuan->satuan_kerja_kode,
                'kode_barang'       => $kodeBarang,
                'nup'               => $nup,
                'nama_barang'       => $pengajuan->nama_barang,
                'merk'              => $pengajuan->merk_tipe,
                'tipe'              => $pengajuan->merk_tipe,
                'kondisi'           => 'Baik',
                'tanggal_perolehan' => date('Y-m-d'),
                'status_penggunaan' => 'Digunakan Sendiri untuk Operasional',
                'nama_pengguna'     => $pengajuan->pemohon_nama,
                'pegawai_nip_baru'  => $pengajuan->pemohon_nip_baru,
                'bast_nomor'        => $pengajuan->nomor_pengajuan,
                'bast_tanggal'      => date('Y-m-d'),
                'bast_file'         => $updateData['bast_file'] ?? null,
                'created_by'        => $request->user()?->email,
                'updated_by'        => $request->user()?->email,
            ]);

            $pengajuan->update(['bmn_barang_id' => $newBarang->id]);
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil disetujui',
            'data'    => $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ]);
    }

    /**
     * Tolak pengajuan BMN oleh Administrator.
     */
    public function reject(Request $request, $id)
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'catatan_admin' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Alasan penolakan (catatan admin) wajib diisi',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $pengajuan->update([
            'status'         => 'ditolak',
            'catatan_admin'  => $request->catatan_admin,
            'disetujui_oleh' => $request->user()?->email ?: 'admin',
            'disetujui_pada' => now(),
            'updated_by'     => $request->user()?->email,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN ditolak',
            'data'    => $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ]);
    }

    /**
     * Selesaikan pengajuan BMN (misal barang peminjaman dikembalikan atau perbaikan rampung).
     */
    public function complete(Request $request, $id)
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $pengajuan->update([
            'status'     => 'selesai',
            'updated_by' => $request->user()?->email,
        ]);

        // Kembalikan status aset jika peminjaman atau pemeliharaan selesai
        if ($pengajuan->bmn_barang_id) {
            $barang = BmnBarang::find($pengajuan->bmn_barang_id);
            if ($barang) {
                if ($pengajuan->jenis_pengajuan === 'peminjaman') {
                    $barang->status_penggunaan = 'Tersedia / Siap Pakai';
                    $barang->nama_pengguna     = null;
                    $barang->pegawai_nip_baru  = null;
                    $barang->save();
                } elseif ($pengajuan->jenis_pengajuan === 'pemeliharaan') {
                    $barang->kondisi           = 'Baik';
                    $barang->status_penggunaan = 'Tersedia / Siap Pakai';
                    $barang->save();
                }
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN telah diselesaikan',
            'data'    => $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ]);
    }

    /**
     * Unduh template file Excel untuk import pengajuan BMN.
     */
    public function downloadTemplate()
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Template Pengajuan BMN');

        $headers = [
            'kategori',
            'jenis_pengajuan',
            'kode_satker',
            'nama_barang',
            'jenis_bmn',
            'merk_tipe',
            'jumlah',
            'pemohon_nama',
            'pemohon_nip_baru',
            'pemohon_email',
            'keperluan',
            'tanggal_mulai',
            'tanggal_selesai',
        ];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col . '1', $header);
            $sheet->getStyle($col . '1')->getFont()->setBold(true);
            $sheet->getStyle($col . '1')->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setARGB('FFE2EFDA');
            $sheet->getStyle($col . '1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $col++;
        }

        // Contoh baris data untuk panduan pengisian
        $sampleRows = [
            [
                'tik',
                'peminjaman',
                '1800',
                'Laptop ThinkPad T14 Gen 3',
                'Laptop',
                'Lenovo ThinkPad T14',
                1,
                'Ahmad Fauzi, S.Stat.',
                '199001012014031001',
                'ahmad.fauzi@bps.go.id',
                'Pengolahan data survei statistik lapangan Sakernas 2026',
                '2026-11-20',
                '2026-11-30',
            ],
            [
                'non_tik',
                'penyerahan',
                '1800',
                'Kamera Sony A7 IV Kit 28-70mm',
                'Camera',
                'Sony Alpha A7 IV',
                1,
                'Budi Santoso, S.Kom.',
                '198805122010121002',
                'budi.santoso@bps.go.id',
                'Penetapan pemegang tetap BAST BMN untuk Tim Humas BPS',
                '2026-11-20',
                '',
            ],
        ];

        $rowIdx = 2;
        foreach ($sampleRows as $row) {
            $col = 'A';
            foreach ($row as $val) {
                if ($col === 'C' || $col === 'I') {
                    $sheet->setCellValueExplicit($col . $rowIdx, (string) $val, \PhpOffice\PhpSpreadsheet\Cell\DataType::TYPE_STRING);
                } else {
                    $sheet->setCellValue($col . $rowIdx, $val);
                }
                $col++;
            }
            $rowIdx++;
        }

        foreach (range('A', 'M') as $colId) {
            $sheet->getColumnDimension($colId)->setAutoSize(true);
        }

        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'template_pengajuan_bmn_');
        $writer->save($tempFile);

        return response()->download($tempFile, 'Template_Import_Pengajuan_BMN.xlsx')->deleteFileAfterSend(true);
    }

    /**
     * Import pengajuan BMN dari file Excel.
     */
    public function import(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:10240',
        ], [
            'file.required' => 'File Excel wajib diunggah.',
            'file.mimes'    => 'Format file harus berupa .xlsx, .xls, atau .csv.',
            'file.max'      => 'Ukuran file maksimal adalah 10MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi file import gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();
            $import = new BmnPengajuanImport($request->user()?->email);
            Excel::import($import, $request->file('file'));

            if (count($import->errors) > 0) {
                DB::rollBack();
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal mengimpor data pengajuan BMN. Terdapat kesalahan validasi.',
                    'errors'  => $import->errors,
                ], 422);
            }

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => "Import berhasil. {$import->importedCount} data pengajuan BMN telah diproses.",
                'count'   => $import->importedCount,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status'  => 'error',
                'message' => 'Terjadi kesalahan saat memproses file import: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Hapus pengajuan BMN.
     */
    public function destroy($id)
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($pengajuan->file_lampiran) {
            $uploader->delete($pengajuan->file_lampiran);
        }
        if ($pengajuan->bast_file) {
            $uploader->delete($pengajuan->bast_file);
        }

        $pengajuan->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil dihapus',
        ]);
    }
}
