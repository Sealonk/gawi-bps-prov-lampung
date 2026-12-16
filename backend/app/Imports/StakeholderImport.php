<?php

namespace App\Imports;

use App\Models\Stakeholder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

/**
 * Importer Excel/CSV untuk data Master Stakeholder & Relasi Daerah.
 * Hanya memproses sheet pertama (index 0) agar sheet petunjuk pengisian diabaikan.
 */
class StakeholderImport implements ToCollection, WithHeadingRow, WithMultipleSheets
{
    public int $importedCount = 0;

    public int $createdCount = 0;

    public int $updatedCount = 0;

    /** @var array<int, string> */
    public array $errors = [];

    private ?string $actorEmail;

    public function __construct(?string $actorEmail = null)
    {
        $this->actorEmail = $actorEmail;
    }

    /**
     * Batasi impor hanya pada sheet pertama (Template Stakeholder).
     *
     * @return array<int, self>
     */
    public function sheets(): array
    {
        return [
            0 => $this,
        ];
    }

    public function collection(Collection $rows): void
    {
        $validRows = [];

        foreach ($rows as $index => $row) {
            $raw = $row->toArray();
            if ($this->isRowEmpty($raw)) {
                continue;
            }

            $rowNumber = $index + 2;
            $normalized = $this->normalizeRow($raw);

            $validator = Validator::make($normalized, [
                'nama' => 'required|string|max:255',
                'nama_gelar' => 'nullable|string|max:255',
                'nip' => 'nullable|string|max:50',
                'jenis_kelamin' => 'required|in:L,P',
                'nama_instansi' => 'required|string|max:255',
                'tingkat_daerah' => 'required|in:pemprov,pemkab_pemkot,instansi_vertikal_lain,akademisi,lainnya',
                'jabatan' => 'nullable|string|max:255',
                'golongan_pangkat' => 'nullable|string|max:100',
                'nomor_hp' => 'nullable|string|max:30',
                'email' => 'nullable|email|max:150',
                'status' => 'required|boolean',
                'keterangan' => 'nullable|string',
            ], [
                'nama.required' => 'Kolom Nama Lengkap wajib diisi.',
                'nama_instansi.required' => 'Kolom Nama Instansi wajib diisi.',
                'jenis_kelamin.in' => 'Jenis Kelamin harus L atau P.',
                'tingkat_daerah.in' => 'Tingkat Daerah tidak valid (gunakan: pemprov, pemkab_pemkot, instansi_vertikal_lain, akademisi, atau lainnya).',
                'email.email' => 'Format alamat Email tidak valid.',
            ]);

            if ($validator->fails()) {
                $this->errors[] = 'Baris '.$rowNumber.': '.implode(', ', $validator->errors()->all());
                continue;
            }

            $validRows[] = $normalized;
        }

        if (count($this->errors) > 0) {
            return;
        }

        if (count($validRows) === 0) {
            $this->errors[] = 'Tidak ada baris data yang dapat diimpor pada berkas Excel.';

            return;
        }

        foreach ($validRows as $data) {
            $criteria = ! empty($data['nip'])
                ? ['nip' => $data['nip']]
                : ['nama' => $data['nama'], 'nama_instansi' => $data['nama_instansi']];

            $existing = Stakeholder::where($criteria)->first();

            if ($existing) {
                $existing->update($data);
                $this->updatedCount++;
            } else {
                Stakeholder::create(array_merge($data, [
                    'slug' => (string) Str::uuid(),
                    'created_by' => $this->actorEmail,
                ]));
                $this->createdCount++;
            }

            $this->importedCount++;
        }
    }

    /**
     * Cek apakah seluruh kolom pada baris kosong.
     *
     * @param  array<string, mixed>  $row
     */
    private function isRowEmpty(array $row): bool
    {
        foreach ($row as $value) {
            if ($value !== null && trim((string) $value) !== '') {
                return false;
            }
        }

        return true;
    }

    /**
     * Normalisasi nama kolom template dan nilai enum (jenis kelamin, tingkat daerah, status).
     *
     * @param  array<string, mixed>  $raw
     * @return array<string, mixed>
     */
    private function normalizeRow(array $raw): array
    {
        $get = function (array $keys) use ($raw): ?string {
            foreach ($keys as $key) {
                if (array_key_exists($key, $raw) && $raw[$key] !== null) {
                    $val = trim((string) $raw[$key]);
                    if ($val !== '') {
                        return $val;
                    }
                }
            }

            return null;
        };

        $rawJk = mb_strtolower($get(['jenis_kelamin_lp', 'jenis_kelamin', 'jk']) ?? 'l');
        $jenisKelamin = match (true) {
            in_array($rawJk, ['p', 'perempuan', 'wanita', 'f', 'female'], true) => 'P',
            in_array($rawJk, ['l', 'laki-laki', 'laki laki', 'pria', 'm', 'male'], true) => 'L',
            default => strtoupper($rawJk),
        };

        $rawTingkat = mb_strtolower($get(['tingkat_daerah', 'tingkat']) ?? 'pemprov');
        $tingkatDaerah = match (true) {
            in_array($rawTingkat, ['pemprov', 'pemprov lampung', 'pemerintah provinsi', 'pemerintah provinsi lampung', 'provinsi'], true) => 'pemprov',
            in_array($rawTingkat, ['pemkab_pemkot', 'pemkab / pemkot', 'pemkab/pemkot', 'pemkab', 'pemkot', 'kabupaten/kota'], true) => 'pemkab_pemkot',
            in_array($rawTingkat, ['instansi_vertikal_lain', 'instansi vertikal', 'instansi vertikal lain', 'vertikal'], true) => 'instansi_vertikal_lain',
            in_array($rawTingkat, ['akademisi', 'akademisi / pt', 'akademisi/pt', 'akademisi / perguruan tinggi', 'perguruan tinggi', 'universitas'], true) => 'akademisi',
            in_array($rawTingkat, ['lainnya', 'lain-lain', 'other'], true) => 'lainnya',
            default => $rawTingkat,
        };

        $rawStatus = mb_strtolower($get(['status_aktiftidak_aktif', 'status_aktif_tidak_aktif', 'status_aktifnonaktif', 'status_aktif_nonaktif', 'status']) ?? 'aktif');
        $status = ! in_array($rawStatus, ['0', 'tidak aktif', 'nonaktif', 'non-aktif', 'inactive', 'false', 'tidak'], true);

        return [
            'nama' => $get(['nama_lengkap', 'nama']) ?? '',
            'nama_gelar' => $get(['nama_dengan_gelar', 'nama_gelar']),
            'nip' => $get(['nip', 'nip_asn']),
            'jenis_kelamin' => $jenisKelamin,
            'nama_instansi' => $get(['nama_instansi', 'instansi', 'nama_dinas']) ?? '',
            'tingkat_daerah' => $tingkatDaerah,
            'jabatan' => $get(['jabatan']),
            'golongan_pangkat' => $get(['golongan_pangkat', 'golongan', 'pangkat']),
            'nomor_hp' => $get(['nomor_hp_whatsapp', 'nomor_hp', 'no_hp', 'whatsapp', 'hp']),
            'email' => $get(['email', 'alamat_email']),
            'status' => $status,
            'keterangan' => $get(['keterangan', 'catatan']),
        ];
    }
}
