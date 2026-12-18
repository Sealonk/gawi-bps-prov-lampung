<?php

namespace App\Imports;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\SatuanKerja;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class BmnBarangImport implements ToCollection, WithHeadingRow
{
    public int $importedCount = 0;
    public int $updatedCount = 0;
    public array $errors = [];

    public function __construct(
        private readonly ?string $actorEmail,
        private readonly ?string $forcedSatkerKode = null
    ) {}

    public function collection(Collection $rows): void
    {
        $nowWib = Carbon::now('Asia/Jakarta');

        foreach ($rows as $index => $row) {
            $baris = $index + 2;
            $kodeBarang = trim((string) ($row['kode_barang'] ?? ''));
            $nup = trim((string) ($row['nup'] ?? ''));
            $namaBarang = trim((string) ($row['nama_barang'] ?? ''));

            if ($kodeBarang === '' && $namaBarang === '') {
                continue;
            }

            if ($kodeBarang === '' || $nup === '' || $namaBarang === '') {
                $this->errors[] = "Baris {$baris}: Kolom kode_barang, nup, dan nama_barang wajib diisi.";
                continue;
            }

            $rawSatker = $this->forcedSatkerKode ?: trim((string) ($row['kode_satker'] ?? $row['satuan_kerja_kode'] ?? '1800'));
            $satkerKode = $this->normalizeSatkerKode($rawSatker);

            $jenisBmn = trim((string) ($row['jenis_bmn'] ?? 'Peralatan BMN'));
            $kategori = $this->resolveKategori((string) ($row['kategori'] ?? ''), $jenisBmn);
            $kondisi = $this->normalizeKondisi((string) ($row['kondisi'] ?? 'Baik'));

            $payload = [
                'kategori'          => $kategori,
                'jenis_bmn'         => $jenisBmn,
                'satuan_kerja_kode' => $satkerKode,
                'kode_barang'       => $kodeBarang,
                'nup'               => $nup,
                'nama_barang'       => $namaBarang,
                'merk'              => trim((string) ($row['merk'] ?? '')) ?: null,
                'tipe'              => trim((string) ($row['tipe'] ?? '')) ?: null,
                'kondisi'           => $kondisi,
                'tanggal_perolehan' => $this->parseTanggal($row['tanggal_perolehan'] ?? null),
                'nilai_perolehan'   => is_numeric($row['nilai_perolehan'] ?? null) ? (float) $row['nilai_perolehan'] : 0,
                'status_penggunaan' => trim((string) ($row['status_penggunaan'] ?? 'Digunakan Sendiri untuk Operasional')),
                'no_psp'            => trim((string) ($row['no_psp'] ?? '')) ?: null,
                'tanggal_psp'       => $this->parseTanggal($row['tanggal_psp'] ?? null),
                'nama_pengguna'     => trim((string) ($row['nama_pemegang'] ?? $row['nama_pengguna'] ?? '')) ?: null,
                'bast_nomor'        => trim((string) ($row['bast'] ?? $row['bast_nomor'] ?? '')) ?: null,
                'updated_by'        => $this->actorEmail,
            ];

            $existing = BmnBarang::where('satuan_kerja_kode', $satkerKode)
                ->where('kode_barang', $kodeBarang)
                ->where('nup', $nup)
                ->first();

            if ($existing) {
                $existing->update($payload);
                $this->updatedCount++;
            } else {
                $payload['created_by'] = $this->actorEmail;
                $barang = BmnBarang::create($payload);
                $this->importedCount++;

                BmnBarangRiwayat::create([
                    'bmn_barang_id'             => $barang->id,
                    'jenis_aktivitas'           => 'registrasi_awal',
                    'kondisi_sesudah'           => $barang->kondisi,
                    'status_penggunaan_sesudah' => $barang->status_penggunaan,
                    'pemegang_sesudah_nama'     => $barang->nama_pengguna,
                    'metode_pencatatan'         => 'import',
                    'catatan'                   => 'Import massal master data BMN dari file Excel.',
                    'tanggal_pencatatan'        => $nowWib,
                    'dicatat_oleh'              => $this->actorEmail,
                ]);
            }
        }
    }

    private function normalizeSatkerKode(string $raw): string
    {
        if (SatuanKerja::where('kode', $raw)->exists()) {
            return $raw;
        }
        // Tangani kode satker panjang DIPA BPS (misal 054011200428321000KD -> 1800)
        return SatuanKerja::where('kode', '1800')->exists() ? '1800' : $raw;
    }

    private function resolveKategori(string $rawKategori, string $jenisBmn): string
    {
        $clean = strtolower(trim($rawKategori));
        if (in_array($clean, ['tik', 'non_tik'], true)) {
            return $clean;
        }

        return str_contains(strtolower($jenisBmn), 'non tik') ? 'non_tik' : 'tik';
    }

    private function normalizeKondisi(string $raw): string
    {
        $val = strtolower(trim($raw));
        if (str_contains($val, 'berat')) {
            return 'Rusak Berat';
        }
        if (str_contains($val, 'ringan')) {
            return 'Rusak Ringan';
        }

        return 'Baik';
    }

    private function parseTanggal(mixed $val): ?string
    {
        if (empty($val)) {
            return null;
        }

        try {
            if (is_numeric($val)) {
                return \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject((float) $val)->format('Y-m-d');
            }

            return Carbon::parse((string) $val, 'Asia/Jakarta')->format('Y-m-d');
        } catch (\Throwable) {
            return null;
        }
    }
}