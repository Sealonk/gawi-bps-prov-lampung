<?php

namespace App\Imports;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\TimKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class PegawaiImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $validRows = [];

        // 1. Validasi Semua Baris Terlebih Dahulu
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Normalisasi Key untuk fleksibilitas nama kolom header
            // Satuan Kerja
            if (! isset($rowArray['satuan_kerja'])) {
                if (isset($rowArray['kode_satuan_kerja'])) {
                    $rowArray['satuan_kerja'] = $rowArray['kode_satuan_kerja'];
                } elseif (isset($rowArray['satker'])) {
                    $rowArray['satuan_kerja'] = $rowArray['satker'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['satuan_kerja'] = $rowArray['kode_satker'];
                } else {
                    $rowArray['satuan_kerja'] = null;
                }
            }

            // Tim Kerja
            if (! isset($rowArray['tim_kerja'])) {
                if (isset($rowArray['kode_tim_kerja'])) {
                    $rowArray['tim_kerja'] = $rowArray['kode_tim_kerja'];
                } elseif (isset($rowArray['tim'])) {
                    $rowArray['tim_kerja'] = $rowArray['tim'];
                } elseif (isset($rowArray['kode_tim'])) {
                    $rowArray['tim_kerja'] = $rowArray['kode_tim'];
                } else {
                    $rowArray['tim_kerja'] = null;
                }
            }

            // Nama
            if (! isset($rowArray['nama'])) {
                if (isset($rowArray['nama_pegawai'])) {
                    $rowArray['nama'] = $rowArray['nama_pegawai'];
                } elseif (isset($rowArray['nama_lengkap'])) {
                    $rowArray['nama'] = $rowArray['nama_lengkap'];
                }
            }

            // Email
            if (! isset($rowArray['email_bps'])) {
                if (isset($rowArray['email'])) {
                    $rowArray['email_bps'] = $rowArray['email'];
                } elseif (isset($rowArray['alamat_email'])) {
                    $rowArray['email_bps'] = $rowArray['alamat_email'];
                }
            }

            // Jenis Kelamin
            if (! isset($rowArray['jenis_kelamin'])) {
                if (isset($rowArray['jk'])) {
                    $rowArray['jenis_kelamin'] = $rowArray['jk'];
                } elseif (isset($rowArray['gender'])) {
                    $rowArray['jenis_kelamin'] = $rowArray['gender'];
                } elseif (isset($rowArray['sex'])) {
                    $rowArray['jenis_kelamin'] = $rowArray['sex'];
                }
            }

            // Skip jika baris benar-benar kosong (mencegah error validasi pada baris kosong di akhir file Excel)
            if (empty($rowArray['nama']) && empty($rowArray['email_bps']) && empty($rowArray['satuan_kerja'])) {
                continue;
            }

            // Trim whitespace for critical fields

            // Trim whitespace for critical fields
            if (isset($rowArray['email_bps'])) {
                $rowArray['email_bps'] = trim($rowArray['email_bps']);
            }
            if (isset($rowArray['nama'])) {
                $rowArray['nama'] = trim($rowArray['nama']);
            }
            if (isset($rowArray['jenis_kelamin'])) {
                $rowArray['jenis_kelamin'] = trim($rowArray['jenis_kelamin']);
            }
            if (isset($rowArray['satuan_kerja'])) {
                $rowArray['satuan_kerja'] = trim($rowArray['satuan_kerja']);
            }
            if (isset($rowArray['tim_kerja'])) {
                $rowArray['tim_kerja'] = trim($rowArray['tim_kerja']);
            }

            $validator = Validator::make($rowArray, [
                'satuan_kerja' => 'required|exists:satuan_kerjas,kode',
                'tim_kerja' => 'nullable|exists:tim_kerjas,kode',
                'nama' => 'required',
                'email_bps' => 'required|email',
                'jenis_kelamin' => 'required|in:L,P',
            ], [
                'satuan_kerja.required' => 'Kolom Kode Satuan Kerja wajib diisi.',
                'satuan_kerja.exists' => "Satuan Kerja dengan kode '{$rowArray['satuan_kerja']}' tidak ditemukan.",
                'tim_kerja.exists' => "Tim Kerja dengan kode '{$rowArray['tim_kerja']}' tidak ditemukan.",
                'nama.required' => 'Kolom Nama Pegawai wajib diisi.',
                'email_bps.required' => 'Kolom Email BPS wajib diisi.',
                'jenis_kelamin.required' => 'Kolom Jenis Kelamin wajib diisi (L/P).',
                'jenis_kelamin.in' => 'Jenis Kelamin harus L atau P.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue;
            }

            // Lookup Satuan Kerja by Kode
            $kodeSatker = trim($rowArray['satuan_kerja']);
            $satker = SatuanKerja::where('kode', $kodeSatker)->first();

            // Lookup Tim Kerja by Kode (Optional)
            $timKerjaId = null;
            if (isset($rowArray['tim_kerja']) && ! empty($rowArray['tim_kerja'])) {
                $kodeTim = trim($rowArray['tim_kerja']);
                $timKerja = TimKerja::where('kode', $kodeTim)->first();
                if ($timKerja) {
                    $timKerjaId = $timKerja->id;
                }
            }

            $validRows[] = [
                'row' => $rowArray,
                'satker_kode' => $satker->kode,
                'tim_kerja_id' => $timKerjaId,
            ];
        }

        // Jika ada error, hentikan proses dan jangan simpan apapun
        if (count($this->errors) > 0) {
            return;
        }

        // 2. Eksekusi Penyimpanan Data (Jika tidak ada error)
        foreach ($validRows as $data) {
            $rowArray = $data['row'];

            try {
                Pegawai::updateOrCreate(
                    [
                        'email_bps' => trim($rowArray['email_bps']),
                    ],
                    [
                        'satuan_kerja_kode' => $data['satker_kode'],
                        'tim_kerja_id' => $data['tim_kerja_id'],
                        'slug' => Str::uuid(),
                        'nama' => trim($rowArray['nama']),
                        'nama_gelar' => isset($rowArray['nama_gelar']) ? trim($rowArray['nama_gelar']) : null,
                        'jenis_kelamin' => trim($rowArray['jenis_kelamin']),
                        'nip_baru' => isset($rowArray['nip_baru']) ? trim($rowArray['nip_baru']) : null,
                        'nip_lama' => isset($rowArray['nip_lama']) ? trim($rowArray['nip_lama']) : null,
                        'email_personal' => isset($rowArray['email_personal']) ? trim($rowArray['email_personal']) : null,
                        'nomor_hp' => isset($rowArray['nomor_hp']) ? trim($rowArray['nomor_hp']) : null,
                        'jabatan' => isset($rowArray['jabatan']) ? trim($rowArray['jabatan']) : null,
                        'golongan' => isset($rowArray['golongan']) ? trim($rowArray['golongan']) : null,
                        'pangkat' => isset($rowArray['pangkat']) ? trim($rowArray['pangkat']) : null,
                        'status' => true,
                    ]
                );
                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan pegawai '.$rowArray['nama'].': '.$e->getMessage();
            }
        }
    }
}
