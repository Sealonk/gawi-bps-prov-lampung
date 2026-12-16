<?php

namespace App\Imports;

use App\Models\Pegawai;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\PerjadinSuratTugasAddition;
use App\Models\SatuanKerja;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class SuratTugasImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $validRows = [];

        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            if (empty($rowArray['kode_satuan_kerja']) && empty($rowArray['no_surat'])) {
                continue;
            }

            if (! isset($rowArray['kode_satuan_kerja'])) {
                if (isset($rowArray['satuan_kerja_kode'])) {
                    $rowArray['kode_satuan_kerja'] = $rowArray['satuan_kerja_kode'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['kode_satuan_kerja'] = $rowArray['kode_satker'];
                } else {
                    $rowArray['kode_satuan_kerja'] = null;
                }
            }

            foreach ($rowArray as $key => $value) {
                if (is_string($value)) {
                    $rowArray[$key] = trim($value);
                }
            }

            if (isset($rowArray['tgl_surat']) && is_numeric($rowArray['tgl_surat'])) {
                $rowArray['tgl_surat'] = Carbon::createFromDate(1900, 1, 1)->addDays($rowArray['tgl_surat'] - 2)->format('Y-m-d');
            }
            if (isset($rowArray['tgl_berangkat']) && is_numeric($rowArray['tgl_berangkat'])) {
                $rowArray['tgl_berangkat'] = Carbon::createFromDate(1900, 1, 1)->addDays($rowArray['tgl_berangkat'] - 2)->format('Y-m-d');
            }
            if (isset($rowArray['tgl_pulang']) && is_numeric($rowArray['tgl_pulang'])) {
                $rowArray['tgl_pulang'] = Carbon::createFromDate(1900, 1, 1)->addDays($rowArray['tgl_pulang'] - 2)->format('Y-m-d');
            }

            $validator = Validator::make($rowArray, [
                'kode_satuan_kerja' => 'required|exists:satuan_kerjas,kode',
                'no_surat' => 'required',
                'tgl_surat' => 'required|date',
                'judul' => 'required',
                'tujuan_kegiatan' => 'required',
                'lokasi_tujuan' => 'required',
                'tgl_berangkat' => 'required|date',
                'tgl_pulang' => 'required|date|after_or_equal:tgl_berangkat',
            ], [
                'kode_satuan_kerja.required' => 'Kolom Kode Satuan Kerja wajib diisi.',
                'kode_satuan_kerja.exists' => "Kode Satuan Kerja '{$rowArray['kode_satuan_kerja']}' tidak ditemukan.",
                'no_surat.required' => 'Kolom No Surat wajib diisi.',
                'tgl_surat.required' => 'Kolom Tgl Surat wajib diisi.',
                'tgl_surat.date' => 'Format Tgl Surat tidak valid.',
                'judul.required' => 'Kolom Judul wajib diisi.',
                'tujuan_kegiatan.required' => 'Kolom Tujuan Kegiatan wajib diisi.',
                'lokasi_tujuan.required' => 'Kolom Lokasi Tujuan wajib diisi.',
                'tgl_berangkat.required' => 'Kolom Tgl Berangkat wajib diisi.',
                'tgl_berangkat.date' => 'Format Tgl Berangkat tidak valid.',
                'tgl_pulang.required' => 'Kolom Tgl Pulang wajib diisi.',
                'tgl_pulang.date' => 'Format Tgl Pulang tidak valid.',
                'tgl_pulang.after_or_equal' => 'Tgl Pulang harus sama atau setelah Tgl Berangkat.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue;
            }

            $validRows[] = $rowArray;
        }

        if (count($this->errors) > 0) {
            return;
        }

        foreach ($validRows as $rowArray) {
            try {
                $satker = SatuanKerja::where('kode', $rowArray['kode_satuan_kerja'])->first();

                $existing = PerjadinSuratTugas::where('no_surat', $rowArray['no_surat'])->first();
                if ($existing) {
                    $this->errors[] = "Baris dengan No Surat '{$rowArray['no_surat']}' sudah ada.";

                    continue;
                }

                $sumberAnggaran = isset($rowArray['sumber_anggaran']) && ! empty($rowArray['sumber_anggaran']) ? $rowArray['sumber_anggaran'] : null;
                $kodeAnggaran = null;
                if (isset($rowArray['pembebanan']) && ! empty($rowArray['pembebanan'])) {
                    $kodeAnggaran = $rowArray['pembebanan'];
                } elseif (isset($rowArray['kode_anggaran']) && ! empty($rowArray['kode_anggaran'])) {
                    $kodeAnggaran = $rowArray['kode_anggaran'];
                }

                $outputKegiatan = isset($rowArray['output']) && ! empty($rowArray['output']) ? $rowArray['output'] : null;

                $mengingatValue = null;
                if (isset($rowArray['mengingat']) && ! empty($rowArray['mengingat'])) {
                    $mengingatItems = array_map('trim', explode(',', $rowArray['mengingat']));
                    $mengingatValue = json_encode($mengingatItems);
                }

                $menimbangValue = isset($rowArray['menimbang']) && ! empty($rowArray['menimbang']) ? $rowArray['menimbang'] : null;

                $tahunAnggaran = isset($rowArray['tahun_anggaran']) && ! empty($rowArray['tahun_anggaran']) ? (int) $rowArray['tahun_anggaran'] : null;

                $tglSurat = Carbon::parse($rowArray['tgl_surat']);
                $now = Carbon::now();
                $timestamp = $tglSurat->copy()->setTime($now->hour, $now->minute, $now->second);

                $suratTugas = new PerjadinSuratTugas([
                    'satuan_kerja_kode' => $satker->kode,
                    'slug' => (string) Str::uuid(),
                    'no_surat' => $rowArray['no_surat'],
                    'tgl_surat' => $rowArray['tgl_surat'],
                    'judul' => $rowArray['judul'],
                    'tujuan_kegiatan' => $rowArray['tujuan_kegiatan'],
                    'output_kegiatan' => $outputKegiatan,
                    'lokasi_tujuan' => $rowArray['lokasi_tujuan'],
                    'tgl_berangkat' => $rowArray['tgl_berangkat'],
                    'tgl_pulang' => $rowArray['tgl_pulang'],
                    'sumber_anggaran' => $sumberAnggaran,
                    'kode_anggaran' => $kodeAnggaran,
                    'status' => true,
                ]);
                $suratTugas->created_at = $timestamp;
                $suratTugas->updated_at = $timestamp;
                $suratTugas->save();

                if (! empty($menimbangValue) || ! empty($mengingatValue)) {
                    PerjadinSuratTugasAddition::create([
                        'surat_tugas_id' => $suratTugas->id,
                        'menimbang' => $menimbangValue,
                        'mengingat' => $mengingatValue,
                    ]);
                }

                if (isset($rowArray['pelaksana_tugas']) && ! empty($rowArray['pelaksana_tugas'])) {
                    $nipList = array_map('trim', explode(',', $rowArray['pelaksana_tugas']));
                    $kategori = isset($rowArray['kategori_pelaksana']) ? strtolower(trim($rowArray['kategori_pelaksana'])) : 'organik';

                    foreach ($nipList as $nip) {
                        if (empty($nip) || $nip === '-') {
                            continue;
                        }

                        if ($kategori === 'mitra') {
                            $mitra = \App\Models\Mitra::where('nik_nip', $nip)->first();
                            if ($mitra) {
                                PerjadinPelaksana::create([
                                    'surat_tugas_id' => $suratTugas->id,
                                    'nip_nik' => $mitra->nik_nip,
                                    'tipe_pelaksana' => 'Mitra',
                                    'is_ketua_tim' => false,
                                    'status_kehadiran' => 'rencana',
                                ]);
                            }
                        } else {
                            $pegawai = Pegawai::where('nip_baru', $nip)->first();
                            if ($pegawai) {
                                PerjadinPelaksana::create([
                                    'surat_tugas_id' => $suratTugas->id,
                                    'nip_nik' => $pegawai->nip_baru,
                                    'tipe_pelaksana' => 'Organik',
                                    'jabatan' => $pegawai->jabatan,
                                    'pangkat_golongan' => $pegawai->pangkat.' ('.$pegawai->golongan.')',
                                    'satuan_kerja_kode' => $pegawai->satuan_kerja_kode,
                                    'is_ketua_tim' => false,
                                    'status_kehadiran' => 'rencana',
                                ]);
                            }
                        }
                    }
                }

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan data baris: '.$e->getMessage();
            }
        }
    }
}
