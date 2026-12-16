<?php

namespace App\Imports;

use App\Models\PerjadinPermohonan;
use App\Models\PerjadinPermohonanPelaksana;
use App\Models\Pegawai;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class PermohonanPelaksanaDataImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            if (empty($rowArray['permohonan_id']) && empty($rowArray['nip_nik']) && empty($rowArray['pegawai_nip_baru'])) {
                continue;
            }

            foreach ($rowArray as $key => $value) {
                if (is_string($value)) {
                    $rowArray[$key] = trim($value);
                }
            }

            $permohonanId = $rowArray['permohonan_id'] ?? null;
            $nipNik = $rowArray['nip_nik'] ?? $rowArray['pegawai_nip_baru'] ?? $rowArray['mitra_nik_nip'] ?? null;
            $tipe = $rowArray['tipe_pelaksana'] ?? 'Organik';
            $tglBerangkat = $rowArray['tgl_berangkat'] ?? null;
            $tglPulang = $rowArray['tgl_pulang'] ?? null;
            $lokasiTujuan = $rowArray['lokasi_tujuan'] ?? null;

            if (!$permohonanId || !$nipNik || !$tglBerangkat || !$tglPulang || !$lokasiTujuan) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Semua kolom wajib diisi (permohonan_id, nip_nik, tgl_berangkat, tgl_pulang, lokasi_tujuan).';
                continue;
            }

            $permohonan = PerjadinPermohonan::find($permohonanId);
            if (!$permohonan) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Permohonan dengan ID "' . $permohonanId . '" tidak ditemukan.';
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
                PerjadinPermohonanPelaksana::create([
                    'permohonan_id' => $permohonanId,
                    'nip_nik' => $nipNik,
                    'tipe_pelaksana' => $tipe,
                    'jabatan' => $pegawai ? $pegawai->jabatan : ($rowArray['jabatan'] ?? null),
                    'pangkat_golongan' => $pegawai ? $pegawai->pangkat.' ('.$pegawai->golongan.')' : ($rowArray['pangkat_golongan'] ?? null),
                    'satuan_kerja_kode' => $pegawai ? $pegawai->satuan_kerja_kode : ($rowArray['satuan_kerja_kode'] ?? null),
                    'is_ketua_tim' => (bool) ($rowArray['is_ketua_tim'] ?? 0),
                    'tgl_berangkat' => $tglBerangkat,
                    'tgl_pulang' => $tglPulang,
                    'lokasi_tujuan' => $lokasiTujuan,
                ]);

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': Gagal menyimpan - ' . $e->getMessage();
            }
        }
    }
}
