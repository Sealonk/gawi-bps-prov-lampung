<?php

namespace App\Imports;

use App\Models\BmnPengajuan;
use App\Models\Pegawai;
use App\Models\SatuanKerja;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class BmnPengajuanImport implements ToCollection, WithHeadingRow
{
    public int $importedCount = 0;
    public array $errors = [];
    protected ?string $userEmail;

    public function __construct(?string $userEmail = null)
    {
        $this->userEmail = $userEmail;
    }

    public function collection(Collection $rows)
    {
        $validRows = [];

        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Skip empty rows
            if (empty($rowArray['nama_barang']) && empty($rowArray['pemohon_nama']) && empty($rowArray['keperluan'])) {
                continue;
            }

            // Normalisasi key
            $normalized = [
                'kategori'          => $rowArray['kategori'] ?? 'tik',
                'jenis_pengajuan'   => $rowArray['jenis_pengajuan'] ?? ($rowArray['jenis'] ?? 'peminjaman'),
                'satuan_kerja_kode' => $rowArray['satuan_kerja_kode'] ?? ($rowArray['kode_satker'] ?? ($rowArray['kode_satuan_kerja'] ?? null)),
                'nama_barang'       => $rowArray['nama_barang'] ?? ($rowArray['barang'] ?? null),
                'jenis_bmn'         => $rowArray['jenis_bmn'] ?? null,
                'merk_tipe'         => $rowArray['merk_tipe'] ?? ($rowArray['merk'] ?? null),
                'jumlah'            => $rowArray['jumlah'] ?? 1,
                'pemohon_nama'      => $rowArray['pemohon_nama'] ?? ($rowArray['nama_pemohon'] ?? null),
                'pemohon_nip_baru'  => $rowArray['pemohon_nip_baru'] ?? ($rowArray['nip_pemohon'] ?? ($rowArray['nip'] ?? null)),
                'pemohon_email'     => $rowArray['pemohon_email'] ?? ($rowArray['email_pemohon'] ?? ($rowArray['email'] ?? null)),
                'keperluan'         => $rowArray['keperluan'] ?? ($rowArray['keterangan'] ?? null),
                'tanggal_mulai'     => $this->parseDate($rowArray['tanggal_mulai'] ?? ($rowArray['tgl_mulai'] ?? null)),
                'tanggal_selesai'   => $this->parseDate($rowArray['tanggal_selesai'] ?? ($rowArray['tgl_selesai'] ?? null)),
            ];

            // Trim strings
            foreach ($normalized as $k => $v) {
                if (is_string($v)) {
                    $normalized[$k] = trim($v);
                }
            }

            // Parse kategori
            $rawKat = strtolower((string) $normalized['kategori']);
            $normalized['kategori'] = str_contains($rawKat, 'non') ? 'non_tik' : 'tik';

            // Parse jenis_pengajuan
            $rawJenis = strtolower((string) $normalized['jenis_pengajuan']);
            if (str_contains($rawJenis, 'serah') || str_contains($rawJenis, 'bast') || str_contains($rawJenis, 'tetap')) {
                $normalized['jenis_pengajuan'] = 'penyerahan';
            } elseif (str_contains($rawJenis, 'pelihara') || str_contains($rawJenis, 'rusak') || str_contains($rawJenis, 'perbaikan') || str_contains($rawJenis, 'servis')) {
                $normalized['jenis_pengajuan'] = 'pemeliharaan';
            } elseif (str_contains($rawJenis, 'ada') || str_contains($rawJenis, 'baru') || str_contains($rawJenis, 'usul')) {
                $normalized['jenis_pengajuan'] = 'pengadaan_baru';
            } else {
                $normalized['jenis_pengajuan'] = 'peminjaman';
            }

            // Validasi baris
            $validator = Validator::make($normalized, [
                'nama_barang'       => 'required|string|max:255',
                'pemohon_nama'      => 'required|string|max:150',
                'keperluan'         => 'required|string',
                'jumlah'            => 'nullable|integer|min:1',
                'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
                'pemohon_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
                'pemohon_email'     => 'nullable|email|max:100',
                'tanggal_mulai'     => 'nullable|date',
                'tanggal_selesai'   => 'nullable|date',
            ], [
                'nama_barang.required'       => 'Kolom Nama Barang wajib diisi.',
                'pemohon_nama.required'      => 'Kolom Nama Pemohon wajib diisi.',
                'keperluan.required'         => 'Kolom Keperluan wajib diisi.',
                'satuan_kerja_kode.exists'   => "Kode Satker '{$normalized['satuan_kerja_kode']}' tidak ditemukan dalam master satuan kerja.",
                'pemohon_nip_baru.exists'    => "NIP Pemohon '{$normalized['pemohon_nip_baru']}' tidak ditemukan dalam data pegawai.",
                'pemohon_email.email'        => 'Format Email Pemohon tidak valid.',
            ]);

            if ($validator->fails()) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': ' . implode(', ', $validator->errors()->all());
                continue;
            }

            $validRows[] = $normalized;
        }

        // Jika terdapat error validasi, batalkan penyimpanan
        if (count($this->errors) > 0) {
            return;
        }

        // Tentukan counter nomor urut
        $tahun = date('Y');
        $bulan = date('m');
        $lastRecord = BmnPengajuan::whereYear('created_at', $tahun)->orderBy('id', 'desc')->first();
        $nextNum = 1;
        if ($lastRecord && preg_match('/\/(\d+)$/', $lastRecord->nomor_pengajuan, $matches)) {
            $nextNum = ((int) $matches[1]) + 1;
        }

        // Simpan setiap pengajuan
        foreach ($validRows as $row) {
            try {
                $nomorUrut = str_pad((string) $nextNum++, 4, '0', STR_PAD_LEFT);
                $nomorPengajuan = "BMN/{$tahun}/{$bulan}/{$nomorUrut}";

                BmnPengajuan::create([
                    'nomor_pengajuan'   => $nomorPengajuan,
                    'kategori'          => $row['kategori'],
                    'jenis_pengajuan'   => $row['jenis_pengajuan'],
                    'satuan_kerja_kode' => $row['satuan_kerja_kode'],
                    'nama_barang'       => $row['nama_barang'],
                    'jenis_bmn'         => $row['jenis_bmn'],
                    'merk_tipe'         => $row['merk_tipe'],
                    'jumlah'            => !empty($row['jumlah']) ? (int) $row['jumlah'] : 1,
                    'pemohon_nama'      => $row['pemohon_nama'],
                    'pemohon_nip_baru'  => $row['pemohon_nip_baru'],
                    'pemohon_email'     => $row['pemohon_email'],
                    'keperluan'         => $row['keperluan'],
                    'tanggal_mulai'     => $row['tanggal_mulai'],
                    'tanggal_selesai'   => $row['tanggal_selesai'],
                    'status'            => 'menunggu_persetujuan',
                    'created_by'        => $this->userEmail,
                    'updated_by'        => $this->userEmail,
                ]);

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan data baris ' . ($this->importedCount + 1) . ': ' . $e->getMessage();
            }
        }
    }

    /**
     * Konversi nilai tanggal dari format serial Excel atau string ke Y-m-d
     */
    protected function parseDate($value): ?string
    {
        if (empty($value)) {
            return null;
        }

        if (is_numeric($value)) {
            try {
                return Carbon::createFromDate(1900, 1, 1)->addDays($value - 2)->format('Y-m-d');
            } catch (\Throwable $e) {
                // fall through
            }
        }

        try {
            return Carbon::parse($value)->format('Y-m-d');
        } catch (\Throwable $e) {
            return null;
        }
    }
}
