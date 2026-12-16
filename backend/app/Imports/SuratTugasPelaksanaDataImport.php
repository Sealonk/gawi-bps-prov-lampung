<?php

namespace App\Imports;

use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\Pegawai;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class SuratTugasPelaksanaDataImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            if (empty($rowArray['surat_tugas_id']) && empty($rowArray['nip_nik']) && empty($rowArray['pegawai_nip_baru'])) {
                continue;
            }

            foreach ($rowArray as $key => $value) {
                if (is_string($value)) {
                    $rowArray[$key] = trim($value);
                }
            }

            $suratTugasId = $rowArray['surat_tugas_id'] ?? null;
            $nipNik = $rowArray['nip_nik'] ?? $rowArray['pegawai_nip_baru'] ?? $rowArray['mitra_nik_nip'] ?? null;
            $tipe = $rowArray['tipe_pelaksana'] ?? 'Organik';

            if (!$suratTugasId || !$nipNik) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': surat_tugas_id dan nip_nik wajib diisi.';
                continue;
            }

            $suratTugas = PerjadinSuratTugas::find($suratTugasId);
            if (!$suratTugas) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Surat Tugas dengan ID "' . $suratTugasId . '" tidak ditemukan.';
                continue;
            }

            $pegawai = null;
            if (strtolower($tipe) === 'organik') {
                $pegawai = Pegawai::where('nip_baru', $nipNik)->first();
                if (!$pegawai) {
                    $this->errors[] = 'Baris ' . ($index + 2) . ': Pegawai dengan NIP "' . $nipNik . '" tidak ditemukan.';
                    continue;
                }
            }

            try {
                PerjadinPelaksana::create([
                    'surat_tugas_id' => $suratTugasId,
                    'nip_nik' => $nipNik,
                    'tipe_pelaksana' => $tipe,
                    'jabatan' => $pegawai ? $pegawai->jabatan : ($rowArray['jabatan'] ?? null),
                    'pangkat_golongan' => $pegawai ? $pegawai->pangkat.' ('.$pegawai->golongan.')' : ($rowArray['pangkat_golongan'] ?? null),
                    'satuan_kerja_kode' => $pegawai ? $pegawai->satuan_kerja_kode : ($rowArray['satuan_kerja_kode'] ?? null),
                    'is_ketua_tim' => (bool) ($rowArray['is_ketua_tim'] ?? 0),
                    'status_kehadiran' => (bool) ($rowArray['status_kehadiran'] ?? 1),
                    'keterangan' => null,
                    'created_at' => $rowArray['created_at'] ?: now(),
                    'updated_at' => $rowArray['updated_at'] ?: now(),
                ]);

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Gagal menyimpan - ' . $e->getMessage();
            }
        }
    }
}
