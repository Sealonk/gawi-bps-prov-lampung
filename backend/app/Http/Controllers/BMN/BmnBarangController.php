<?php

namespace App\Http\Controllers\BMN;

use App\Http\Controllers\Controller;
use App\Models\BmnBarang;
use App\Models\BmnPengajuan;
use App\Models\Pegawai;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class BmnBarangController extends Controller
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
     * Tampilkan daftar data BMN (Peralatan dan Mesin TIK / Non-TIK).
     */
    public function index(Request $request)
    {
        $query = BmnBarang::with(['satuanKerja', 'pegawai']);
        $scope = $this->resolveSatkerScope($request);

        // Filter Kategori (tik / non_tik)
        if ($request->filled('kategori') && in_array($request->kategori, ['tik', 'non_tik'])) {
            $query->where('kategori', $request->kategori);
        }

        // Filter Jenis BMN (Laptop, Camera, Video Conference, Note Book, External, dll)
        if ($request->filled('jenis_bmn')) {
            $query->where('jenis_bmn', $request->jenis_bmn);
        }

        // Filter Satuan Kerja (Scope otomatis jika bukan Superadmin/Provinsi)
        if ($scope['effective_satker']) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        // Filter Kondisi
        if ($request->filled('kondisi')) {
            $query->where('kondisi', $request->kondisi);
        }

        // Filter Status Penggunaan
        if ($request->filled('status_penggunaan')) {
            $query->where('status_penggunaan', 'like', "%{$request->status_penggunaan}%");
        }

        // Filter Tahun Perolehan
        if ($request->filled('tahun')) {
            $query->whereYear('tanggal_perolehan', $request->tahun);
        }

        // Pencarian Bebas
        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('nama_barang', 'like', "%{$search}%")
                  ->orWhere('kode_barang', 'like', "%{$search}%")
                  ->orWhere('nup', 'like', "%{$search}%")
                  ->orWhere('merk', 'like', "%{$search}%")
                  ->orWhere('tipe', 'like', "%{$search}%")
                  ->orWhere('nama_pengguna', 'like', "%{$search}%")
                  ->orWhere('no_psp', 'like', "%{$search}%")
                  ->orWhere('bast_nomor', 'like', "%{$search}%")
                  ->orWhereHas('satuanKerja', function ($sq) use ($search) {
                      $sq->where('nama', 'like', "%{$search}%")
                         ->orWhere('kode', 'like', "%{$search}%");
                  });
            });
        }

        $perPage   = (int) $request->query('per_page', 10);
        $sortBy    = $request->query('sort_by', 'id');
        $sortOrder = strtolower($request->query('sort_order', 'desc')) === 'asc' ? 'asc' : 'desc';

        // Allowed sort columns
        $allowedSorts = [
            'id', 'kategori', 'jenis_bmn', 'kode_barang', 'nup',
            'nama_barang', 'merk', 'tipe', 'kondisi', 'tanggal_perolehan',
            'nilai_perolehan', 'satuan_kerja_kode'
        ];
        if (! in_array($sortBy, $allowedSorts)) {
            $sortBy = 'id';
        }

        $items = $query->orderBy($sortBy, $sortOrder)->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data'   => $items,
        ]);
    }

    /**
     * Ringkasan statistik dan metrik BMN (termasuk kesiapan operasional / device readiness).
     */
    public function summary(Request $request)
    {
        $base = BmnBarang::query();
        $scope = $this->resolveSatkerScope($request);

        if ($scope['effective_satker']) {
            $base->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        $totalBarang = (clone $base)->count();
        $totalTik    = (clone $base)->where('kategori', 'tik')->count();
        $totalNonTik = (clone $base)->where('kategori', 'non_tik')->count();

        $kondisiBaik   = (clone $base)->where('kondisi', 'Baik')->count();
        $kondisiRingan = (clone $base)->where('kondisi', 'Rusak Ringan')->count();
        $kondisiBerat  = (clone $base)->where('kondisi', 'Rusak Berat')->count();

        $totalNilai       = (clone $base)->sum('nilai_perolehan');
        $totalNilaiTik    = (clone $base)->where('kategori', 'tik')->sum('nilai_perolehan');
        $totalNilaiNonTik = (clone $base)->where('kategori', 'non_tik')->sum('nilai_perolehan');

        // Kesiapan Operasional (Device Readiness) untuk kegiatan lapangan BPS
        $tersedia = (clone $base)->where('kondisi', '!=', 'Rusak Berat')
            ->where(function ($q) {
                $q->whereNull('nama_pengguna')
                  ->orWhere('nama_pengguna', '')
                  ->orWhere('status_penggunaan', 'like', '%tersedia%')
                  ->orWhere('status_penggunaan', 'like', '%ready%');
            })
            ->where('status_penggunaan', 'not like', '%pinjam%')
            ->where('status_penggunaan', 'not like', '%rusak%')
            ->where('status_penggunaan', 'not like', '%pelihara%')
            ->count();

        $sedangDipinjam = (clone $base)->where('status_penggunaan', 'like', '%pinjam%')->count();
        $dalamPerbaikan = (clone $base)->where(function ($q) {
            $q->where('kondisi', 'Rusak Berat')
              ->orWhere('status_penggunaan', 'like', '%pelihara%')
              ->orWhere('status_penggunaan', 'like', '%perbaikan%')
              ->orWhere('status_penggunaan', 'like', '%servis%');
        })->count();
        $dipakaiTetap = max(0, $totalBarang - ($tersedia + $sedangDipinjam + $dalamPerbaikan));

        // Daftar distinct jenis BMN yang terdaftar
        $jenisList = (clone $base)
            ->select('jenis_bmn', 'kategori')
            ->distinct()
            ->orderBy('jenis_bmn')
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => [
                'total_barang'           => $totalBarang,
                'total_tik'              => $totalTik,
                'total_non_tik'          => $totalNonTik,
                'kondisi_baik'           => $kondisiBaik,
                'kondisi_rusak_ringan'   => $kondisiRingan,
                'kondisi_rusak_berat'    => $kondisiBerat,
                'total_nilai'            => (float) $totalNilai,
                'total_nilai_tik'        => (float) $totalNilaiTik,
                'total_nilai_non_tik'    => (float) $totalNilaiNonTik,
                'jenis_list'             => $jenisList,
                'readiness'              => [
                    'tersedia'        => $tersedia,
                    'dipakai_tetap'   => $dipakaiTetap,
                    'sedang_dipinjam' => $sedangDipinjam,
                    'dalam_perbaikan' => $dalamPerbaikan,
                ],
                'meta'                   => [
                    'user_satker'       => $scope['user_satker'],
                    'is_provinsi'       => $scope['is_provinsi'],
                    'can_filter_satker' => $scope['can_filter'],
                ],
            ],
        ]);
    }

    /**
     * Simpan data BMN baru.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'kategori'          => 'required|in:tik,non_tik',
            'jenis_bmn'         => 'required|string|max:100',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'kode_barang'       => 'required|string|max:50',
            'nup'               => 'required|string|max:20',
            'nama_barang'       => 'required|string|max:255',
            'merk'              => 'nullable|string|max:100',
            'tipe'              => 'nullable|string|max:150',
            'kondisi'           => 'required|in:Baik,Rusak Ringan,Rusak Berat',
            'tanggal_perolehan' => 'nullable|date',
            'nilai_perolehan'   => 'nullable|numeric|min:0',
            'status_penggunaan' => 'nullable|string|max:100',
            'no_psp'            => 'nullable|string|max:100',
            'tanggal_psp'       => 'nullable|date',
            'nama_pengguna'     => 'nullable|string|max:150',
            'pegawai_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
            'bast_nomor'        => 'nullable|string|max:150',
            'bast_tanggal'      => 'nullable|date',
            'bast_file'         => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'foto_barang'       => 'nullable|file|mimes:jpg,jpeg,png|max:5120',
            'catatan'           => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi data BMN gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        $scope = $this->resolveSatkerScope($request);
        if (! $scope['can_filter'] && $scope['user_satker']) {
            $data['satuan_kerja_kode'] = $scope['user_satker'];
        }
        $satkerKode = $data['satuan_kerja_kode'] ?? ($scope['user_satker'] ?: '0000');
        $tahun = date('Y');
        $uploader = app(\App\Services\UploaderStorageService::class);

        // Handle upload berkas BAST
        if ($request->hasFile('bast_file')) {
            $file = $request->file('bast_file');
            $data['bast_file'] = $uploader->upload($file, 'bmn/bast', $satkerKode, $tahun, 'bast-'.time().'-'.$file->getClientOriginalName());
        }

        // Handle upload foto barang
        if ($request->hasFile('foto_barang')) {
            $foto = $request->file('foto_barang');
            $data['foto_barang'] = $uploader->upload($foto, 'bmn/foto', $satkerKode, $tahun, 'foto-'.time().'-'.$foto->getClientOriginalName());
        }

        $data['created_by'] = $request->user()?->email;
        $data['updated_by'] = $request->user()?->email;

        $barang = BmnBarang::create($data);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data BMN berhasil ditambahkan',
            'data'    => $barang->load(['satuanKerja', 'pegawai']),
        ], 201);
    }

    /**
     * Tampilkan detail satu aset BMN.
     */
    public function show($id)
    {
        $barang = BmnBarang::with(['satuanKerja', 'pegawai', 'pengajuans'])->find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data BMN tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $barang,
        ]);
    }

    /**
     * Perbarui data aset BMN.
     */
    public function update(Request $request, $id)
    {
        $barang = BmnBarang::find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data BMN tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'kategori'          => 'sometimes|required|in:tik,non_tik',
            'jenis_bmn'         => 'sometimes|required|string|max:100',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'kode_barang'       => 'sometimes|required|string|max:50',
            'nup'               => 'sometimes|required|string|max:20',
            'nama_barang'       => 'sometimes|required|string|max:255',
            'merk'              => 'nullable|string|max:100',
            'tipe'              => 'nullable|string|max:150',
            'kondisi'           => 'sometimes|required|in:Baik,Rusak Ringan,Rusak Berat',
            'tanggal_perolehan' => 'nullable|date',
            'nilai_perolehan'   => 'nullable|numeric|min:0',
            'status_penggunaan' => 'nullable|string|max:100',
            'no_psp'            => 'nullable|string|max:100',
            'tanggal_psp'       => 'nullable|date',
            'nama_pengguna'     => 'nullable|string|max:150',
            'pegawai_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
            'bast_nomor'        => 'nullable|string|max:150',
            'bast_tanggal'      => 'nullable|date',
            'bast_file'         => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'foto_barang'       => 'nullable|file|mimes:jpg,jpeg,png|max:5120',
            'catatan'           => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi data BMN gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        $uploader = app(\App\Services\UploaderStorageService::class);
        $satkerKode = $data['satuan_kerja_kode'] ?? $barang->satuan_kerja_kode ?? '0000';
        $tahun = date('Y');

        if ($request->hasFile('bast_file')) {
            if ($barang->bast_file) {
                $uploader->delete($barang->bast_file);
            }
            $file = $request->file('bast_file');
            $data['bast_file'] = $uploader->upload($file, 'bmn/bast', $satkerKode, $tahun, 'bast-'.time().'-'.$file->getClientOriginalName());
        }

        if ($request->hasFile('foto_barang')) {
            if ($barang->foto_barang) {
                $uploader->delete($barang->foto_barang);
            }
            $foto = $request->file('foto_barang');
            $data['foto_barang'] = $uploader->upload($foto, 'bmn/foto', $satkerKode, $tahun, 'foto-'.time().'-'.$foto->getClientOriginalName());
        }

        $data['updated_by'] = $request->user()?->email;

        $barang->update($data);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data BMN berhasil diperbarui',
            'data'    => $barang->fresh()->load(['satuanKerja', 'pegawai']),
        ]);
    }

    /**
     * Hapus data BMN.
     */
    public function destroy($id)
    {
        $barang = BmnBarang::find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data BMN tidak ditemukan',
            ], 404);
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($barang->bast_file) {
            $uploader->delete($barang->bast_file);
        }
        if ($barang->foto_barang) {
            $uploader->delete($barang->foto_barang);
        }

        $barang->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data BMN berhasil dihapus',
        ]);
    }

    /**
     * Cek tanggungan BMN untuk pegawai tertentu (Asset Clearance saat mutasi / pensiun).
     */
    public function clearance(Request $request)
    {
        $search = trim((string) $request->query('nip', $request->query('search', '')));
        if (empty($search)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Parameter NIP atau Nama pegawai wajib diisi.',
            ], 422);
        }

        $pegawai = Pegawai::where('nip_baru', $search)
            ->orWhere('nip', $search)
            ->orWhere('nama_lengkap', 'like', "%{$search}%")
            ->first();

        $nip = $pegawai ? $pegawai->nip_baru : $search;

        $barangTetap = BmnBarang::with('satuanKerja')
            ->where(function ($q) use ($nip, $search, $pegawai) {
                if ($pegawai) {
                    $q->where('pegawai_nip_baru', $pegawai->nip_baru)
                      ->orWhere('nama_pengguna', 'like', "%{$pegawai->nama_lengkap}%");
                } else {
                    $q->where('pegawai_nip_baru', $nip)
                      ->orWhere('nama_pengguna', 'like', "%{$search}%");
                }
            })
            ->get();

        $peminjamanAktif = BmnPengajuan::with(['barang', 'satuanKerja'])
            ->where('status', 'disetujui')
            ->where(function ($q) use ($nip, $search, $pegawai) {
                if ($pegawai) {
                    $q->where('pemohon_nip_baru', $pegawai->nip_baru)
                      ->orWhere('pemohon_nama', 'like', "%{$pegawai->nama_lengkap}%");
                } else {
                    $q->where('pemohon_nip_baru', $nip)
                      ->orWhere('pemohon_nama', 'like', "%{$search}%");
                }
            })
            ->get();

        $totalTanggungan = $barangTetap->count() + $peminjamanAktif->count();
        $isClear = $totalTanggungan === 0;

        return response()->json([
            'status' => 'success',
            'data'   => [
                'pegawai'           => $pegawai,
                'is_clear'          => $isClear,
                'status_tanggungan' => $isClear ? 'BEBAS_TANGGUNGAN' : 'MEMILIKI_TANGGUNGAN',
                'total_tanggungan'  => $totalTanggungan,
                'barang_tetap'      => $barangTetap,
                'peminjaman_aktif'  => $peminjamanAktif,
            ],
        ]);
    }

    /**
     * Ekspor data BMN dalam bentuk array JSON / CSV.
     */
    public function export(Request $request)
    {
        $query = BmnBarang::with(['satuanKerja', 'pegawai']);

        if ($request->filled('kategori')) {
            $query->where('kategori', $request->kategori);
        }
        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }
        if ($request->filled('kondisi')) {
            $query->where('kondisi', $request->kondisi);
        }

        $items = $query->orderBy('kategori')->orderBy('kode_barang')->orderBy('nup')->get();

        return response()->json([
            'status' => 'success',
            'data'   => $items,
        ]);
    }
}
