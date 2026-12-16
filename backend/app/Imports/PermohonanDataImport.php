<?php

namespace App\Imports;

use App\Models\PerjadinPermohonan;
use App\Models\PerjadinPermohonanPelaksana;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class PermohonanDataImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $allowedOutputs = ['Laporan', 'Sertifikat', 'Bahan Materi'];

        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            if (empty($rowArray['id']) && empty($rowArray['judul'])) {
                continue;
            }

            foreach ($rowArray as $key => $value) {
                if (is_string($value)) {
                    $rowArray[$key] = trim($value);
                }
            }

            $id = $rowArray['id'] ?? null;
            $satkerKode = $rowArray['satuan_kerja_kode'] ?? null;
            $slug = $rowArray['slug'] ?? null;
            $judul = $rowArray['judul'] ?? null;
            $tujuanKegiatan = $rowArray['tujuan_kegiatan'] ?? null;

            if (!$satkerKode || !$judul || !$tujuanKegiatan) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Kolom satuan_kerja_kode, judul, dan tujuan_kegiatan wajib diisi.';
                continue;
            }

            $satker = SatuanKerja::where('kode', $satkerKode)->first();
            if (!$satker) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Satuan Kerja dengan kode "' . $satkerKode . '" tidak ditemukan.';
                continue;
            }

            try {
                $rawOutput = $rowArray['output_kegiatan'] ?? null;
                $outputKegiatan = in_array($rawOutput, $allowedOutputs, true) ? $rawOutput : 'Lainnya';

                $existing = PerjadinPermohonan::find($id);
                if ($existing) {
                    $existing->update([
                        'satuan_kerja_kode' => $satker->kode,
                        'slug' => $slug ?: (string) \Illuminate\Support\Str::uuid(),
                        'judul' => $judul,
                        'tujuan_kegiatan' => $tujuanKegiatan,
                        'output_kegiatan' => $outputKegiatan,
                        'sumber_anggaran' => $rowArray['sumber_anggaran'] ?: null,
                        'kode_anggaran' => $rowArray['kode_anggaran'] ?: null,
                        'pembuat_nip_baru' => $rowArray['pembuat_nip_baru'] ?: null,
                        'status' => $rowArray['status'] ?: 'draft',
                        'created_at' => $rowArray['created_at'] ?: now(),
                        'updated_at' => $rowArray['updated_at'] ?: now(),
                    ]);
                } else {
                    PerjadinPermohonan::create([
                        'id' => $id,
                        'satuan_kerja_kode' => $satker->kode,
                        'slug' => $slug ?: (string) \Illuminate\Support\Str::uuid(),
                        'judul' => $judul,
                        'tujuan_kegiatan' => $tujuanKegiatan,
                        'output_kegiatan' => $outputKegiatan,
                        'sumber_anggaran' => $rowArray['sumber_anggaran'] ?: null,
                        'kode_anggaran' => $rowArray['kode_anggaran'] ?: null,
                        'pembuat_nip_baru' => $rowArray['pembuat_nip_baru'] ?: null,
                        'status' => $rowArray['status'] ?: 'draft',
                        'created_at' => $rowArray['created_at'] ?: now(),
                        'updated_at' => $rowArray['updated_at'] ?: now(),
                    ]);
                }

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Gagal menyimpan - ' . $e->getMessage();
            }
        }
    }
}
