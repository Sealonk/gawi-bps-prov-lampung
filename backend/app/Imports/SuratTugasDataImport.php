<?php

namespace App\Imports;

use App\Models\PerjadinSuratTugas;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class SuratTugasDataImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $allowedOutputs = ['Laporan', 'Sertifikat', 'Bahan Materi'];

        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            if (empty($rowArray['id']) && empty($rowArray['no_surat'])) {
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
            $noSurat = $rowArray['no_surat'] ?? null;
            $tglSurat = $rowArray['tgl_surat'] ?? null;
            $judul = $rowArray['judul'] ?? null;
            $tujuanKegiatan = $rowArray['tujuan_kegiatan'] ?? null;
            $lokasiTujuan = $rowArray['lokasi_tujuan'] ?? null;
            $tglBerangkat = $rowArray['tgl_berangkat'] ?? null;
            $tglPulang = $rowArray['tgl_pulang'] ?? null;

            if (!$satkerKode || !$noSurat || !$tglSurat || !$judul || !$tujuanKegiatan || !$lokasiTujuan || !$tglBerangkat || !$tglPulang) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Kolom wajib tidak boleh kosong.';
                continue;
            }

            $satker = SatuanKerja::where('kode', $satkerKode)->first();
            if (!$satker) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Satuan Kerja dengan kode "' . $satkerKode . '" tidak ditemukan.';
                continue;
            }

            try {
                $permohonanId = $rowArray['permohonan_id'] ?: null;
                $rawOutput = $rowArray['output_kegiatan'] ?? null;
                $outputKegiatan = in_array($rawOutput, $allowedOutputs, true) ? $rawOutput : 'Lainnya';

                $existing = PerjadinSuratTugas::find($id);
                if ($existing) {
                    $existing->update([
                        'satuan_kerja_kode' => $satker->kode,
                        'permohonan_id' => $permohonanId,
                        'slug' => $slug ?: (string) Str::uuid(),
                        'no_surat' => $noSurat,
                        'tgl_surat' => $tglSurat,
                        'judul' => $judul,
                        'tujuan_kegiatan' => $tujuanKegiatan,
                        'output_kegiatan' => $outputKegiatan,
                        'deskripsi' => $rowArray['deskripsi'] ?: null,
                        'lokasi_tujuan' => $lokasiTujuan,
                        'tgl_berangkat' => $tglBerangkat,
                        'tgl_pulang' => $tglPulang,
                        'sumber_anggaran' => $rowArray['sumber_anggaran'] ?: null,
                        'kode_anggaran' => $rowArray['kode_anggaran'] ?: null,
                        'file_path' => $rowArray['file_path'] ?: null,
                        'pembuat_nip_baru' => $rowArray['pembuat_nip_baru'] ?: null,
                        'status' => (bool) ($rowArray['status'] ?? 1),
                        'created_at' => $rowArray['created_at'] ?: now(),
                        'updated_at' => $rowArray['updated_at'] ?: now(),
                    ]);
                } else {
                    PerjadinSuratTugas::create([
                        'id' => $id,
                        'satuan_kerja_kode' => $satker->kode,
                        'permohonan_id' => $permohonanId,
                        'slug' => $slug ?: (string) Str::uuid(),
                        'no_surat' => $noSurat,
                        'tgl_surat' => $tglSurat,
                        'judul' => $judul,
                        'tujuan_kegiatan' => $tujuanKegiatan,
                        'output_kegiatan' => $outputKegiatan,
                        'deskripsi' => $rowArray['deskripsi'] ?: null,
                        'lokasi_tujuan' => $lokasiTujuan,
                        'tgl_berangkat' => $tglBerangkat,
                        'tgl_pulang' => $tglPulang,
                        'sumber_anggaran' => $rowArray['sumber_anggaran'] ?: null,
                        'kode_anggaran' => $rowArray['kode_anggaran'] ?: null,
                        'file_path' => $rowArray['file_path'] ?: null,
                        'pembuat_nip_baru' => $rowArray['pembuat_nip_baru'] ?: null,
                        'status' => (bool) ($rowArray['status'] ?? 1),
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
