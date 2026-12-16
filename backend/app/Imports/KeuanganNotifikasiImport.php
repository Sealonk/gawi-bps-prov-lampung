<?php

namespace App\Imports;

use App\Models\BankAccount;
use App\Models\KeuanganBlast;
use App\Models\KeuanganKategori;
use App\Models\KeuanganNotifikasi;
use App\Models\KeuanganNotifikasiDetail;
use App\Models\Mitra;
use App\Models\Pegawai;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class KeuanganNotifikasiImport implements ToCollection, WithHeadingRow
{
    public int $importedCount = 0;
    public int $autoFilledPhoneCount = 0;
    public array $errors = [];
    public string $batchId;
    protected ?string $userEmail;
    protected ?string $userSatker;
    protected ?KeuanganKategori $kategoriDefault;
    protected ?KeuanganBlast $blast = null;

    /** @var array<string, KeuanganKategori> */
    protected array $kategoriCache = [];

    public function __construct(
        ?string $userEmail = null,
        ?string $userSatker = null,
        ?KeuanganKategori $kategoriDefault = null
    ) {
        $this->userEmail = $userEmail;
        $this->userSatker = $userSatker;
        $this->kategoriDefault = $kategoriDefault;
        $this->batchId = 'BATCH-' . date('Ymd-His') . '-' . Str::upper(Str::random(4));
    }

    public function collection(Collection $rows)
    {
        $validRows = [];

        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Skip baris kosong
            if (empty($rowArray['nama_penerima']) && empty($rowArray['nama']) && empty($rowArray['perihal']) && empty($rowArray['no_hp']) && empty($rowArray['nip_nik'])) {
                continue;
            }

            // Normalisasi key
            $nama = $rowArray['nama_penerima'] ?? ($rowArray['nama'] ?? ($rowArray['penerima'] ?? null));
            $noHp = $rowArray['no_hp'] ?? ($rowArray['no_wa'] ?? ($rowArray['nomor_hp'] ?? ($rowArray['nomor_wa'] ?? ($rowArray['wa'] ?? null))));
            $perihal = $rowArray['perihal'] ?? ($rowArray['uraian'] ?? ($rowArray['jenis_pembayaran'] ?? ($rowArray['kegiatan'] ?? null)));
            $nominal = $rowArray['nominal'] ?? ($rowArray['jumlah'] ?? ($rowArray['nilai'] ?? 0));
            $nipNik = $rowArray['nip_nik'] ?? ($rowArray['nip'] ?? ($rowArray['nik'] ?? null));
            $email = $rowArray['email'] ?? ($rowArray['alamat_email'] ?? null);
            $namaBank = $rowArray['nama_bank'] ?? ($rowArray['bank'] ?? null);
            $noRekening = $rowArray['no_rekening'] ?? ($rowArray['nomor_rekening'] ?? ($rowArray['rekening'] ?? null));
            $tglTransfer = $rowArray['tanggal_transfer'] ?? ($rowArray['tgl_transfer'] ?? ($rowArray['tanggal'] ?? null));
            $keterangan = $rowArray['keterangan'] ?? ($rowArray['catatan'] ?? null);
            $kategoriRaw = $rowArray['kategori'] ?? null;
            $periodeRaw = $rowArray['periode'] ?? null;

            // Bersihkan string dan nominal
            $cleanNominal = preg_replace('/[^0-9.]/', '', (string) $nominal);
            $cleanNama = trim((string) $nama);
            $cleanNip = !empty($nipNik) ? trim((string) $nipNik) : null;
            $cleanHp = !empty($noHp) ? trim((string) $noHp) : null;
            $cleanEmail = !empty($email) ? trim((string) $email) : null;
            $cleanBank = !empty($namaBank) ? trim((string) $namaBank) : null;
            $cleanRek = !empty($noRekening) ? trim((string) $noRekening) : null;
            $cleanPerihal = trim((string) $perihal);
            $cleanKategori = !empty($kategoriRaw) ? trim((string) $kategoriRaw) : null;

            // =========================================================================
            // PENCARIAN & AUTO-FILL KONTAK (NOMOR HP, REKENING, EMAIL) PEGAWAI / MITRA
            // =========================================================================
            $phoneWasAutoFilled = false;

            // 1. Cek di Master Pegawai
            $pegawai = null;
            if ($cleanNip) {
                $pegawai = Pegawai::where('nip_baru', $cleanNip)
                    ->orWhere('nip_lama', $cleanNip)
                    ->first();
            }
            if (!$pegawai && $cleanNama) {
                $pegawai = Pegawai::where('nama', $cleanNama)
                    ->orWhere('nama_gelar', $cleanNama)
                    ->first();
            }

            if ($pegawai) {
                if (empty($cleanHp) && !empty($pegawai->nomor_hp)) {
                    $cleanHp = trim($pegawai->nomor_hp);
                    $phoneWasAutoFilled = true;
                }
                if (empty($cleanNip) && !empty($pegawai->nip_baru)) {
                    $cleanNip = $pegawai->nip_baru;
                }
                if (empty($cleanEmail)) {
                    $cleanEmail = $pegawai->email_bps ?: $pegawai->email_personal;
                }
            }

            // 2. Jika bukan pegawai atau nomor HP masih kosong, cek di Master Mitra
            if (empty($cleanHp) || empty($cleanNip)) {
                $mitra = null;
                if ($cleanNip) {
                    $mitra = Mitra::where('nik_nip', $cleanNip)->first();
                }
                if (!$mitra && $cleanNama) {
                    $mitra = Mitra::where('nama', $cleanNama)->first();
                }

                if ($mitra) {
                    if (empty($cleanHp) && !empty($mitra->nomor_hp)) {
                        $cleanHp = trim($mitra->nomor_hp);
                        $phoneWasAutoFilled = true;
                    }
                    if (empty($cleanNip) && !empty($mitra->nik_nip)) {
                        $cleanNip = $mitra->nik_nip;
                    }
                }
            }

            // 3. Cek Master Rekening Bank jika nomor rekening masih kosong
            if ((empty($cleanBank) || empty($cleanRek)) && $cleanNip) {
                $bankAccount = BankAccount::where('nip_baru', $cleanNip)
                    ->orWhere('nik_nip', $cleanNip)
                    ->first();
                if ($bankAccount) {
                    if (empty($cleanBank)) $cleanBank = $bankAccount->nama_bank;
                    if (empty($cleanRek)) $cleanRek = $bankAccount->no_rekening;
                }
            }

            if ($phoneWasAutoFilled) {
                $this->autoFilledPhoneCount++;
            }

            $tanggalTransfer = $this->parseDate($tglTransfer) ?: date('Y-m-d');

            $normalized = [
                'nama_penerima'    => $cleanNama,
                'nip_nik'          => $cleanNip,
                'no_hp'            => $cleanHp,
                'email'            => $cleanEmail,
                'perihal'          => $cleanPerihal,
                'nominal'          => is_numeric($cleanNominal) ? (float) $cleanNominal : 0,
                'nama_bank'        => $cleanBank,
                'no_rekening'      => $cleanRek,
                'tanggal_transfer' => $tanggalTransfer,
                'keterangan'       => !empty($keterangan) ? trim((string) $keterangan) : null,
                'kategori'         => $cleanKategori,
                'periode'          => $this->resolvePeriode($periodeRaw, $tanggalTransfer),
            ];

            // Validasi per baris
            $validator = Validator::make($normalized, [
                'nama_penerima' => 'required|string|max:150',
                'no_hp'         => 'nullable|string|max:30',
                'perihal'       => 'required|string|max:255',
                'nominal'       => 'nullable|numeric|min:0',
                'email'         => 'nullable|email|max:100',
                'periode'       => 'nullable|date_format:Y-m',
            ], [
                'nama_penerima.required' => 'Nama Penerima wajib diisi.',
                'perihal.required'       => 'Perihal pembayaran wajib diisi.',
                'nominal.numeric'        => 'Nominal pembayaran harus berupa angka.',
                'email.email'            => 'Format email tidak valid.',
                'periode.date_format'    => 'Format periode harus YYYY-MM (contoh: 2026-11).',
            ]);

            if ($validator->fails()) {
                $this->errors[] = 'Baris ' . ($index + 2) . ': ' . implode(', ', $validator->errors()->all());
                continue;
            }

            $validRows[] = $normalized;
        }

        if (count($this->errors) > 0) {
            return;
        }

        if (count($validRows) === 0) {
            return;
        }

        $this->blast = KeuanganBlast::create([
            'batch_id'       => $this->batchId,
            'kategori_id'    => $this->kategoriDefault?->id,
            'periode'        => collect($validRows)->pluck('periode')->filter()->mode()[0] ?? null,
            'mode'           => 'kategori',
            'total_penerima' => 0,
            'created_by'     => $this->userEmail,
        ]);

        $totalPenerima = 0;

        foreach ($validRows as $item) {
            try {
                $kategori = $this->resolveKategori($item['kategori'], $item['perihal']);

                $notif = new KeuanganNotifikasi([
                    'batch_id'          => $this->batchId,
                    'blast_id'          => $this->blast->id,
                    'kategori_id'       => $kategori?->id,
                    'periode'           => $item['periode'],
                    'jenis'             => 'import',
                    'satuan_kerja_kode' => $this->userSatker,
                    'nama_penerima'     => $item['nama_penerima'],
                    'nip_nik'           => $item['nip_nik'],
                    'no_hp'             => $item['no_hp'],
                    'email'             => $item['email'],
                    'perihal'           => $item['perihal'],
                    'nominal'           => $item['nominal'],
                    'nama_bank'         => $item['nama_bank'],
                    'no_rekening'       => $item['no_rekening'],
                    'tanggal_transfer'  => $item['tanggal_transfer'],
                    'keterangan'        => $item['keterangan'],
                    'status'            => 'pending',
                    'created_by'        => $this->userEmail,
                    'updated_by'        => $this->userEmail,
                ]);
                $notif->save();

                KeuanganNotifikasiDetail::create([
                    'keuangan_notifikasi_id' => $notif->id,
                    'kategori_id'            => $kategori?->id,
                    'label'                  => $kategori?->nama ?: $item['perihal'],
                    'nominal'                => $item['nominal'],
                    'keterangan'             => $item['keterangan'],
                ]);

                $notif->load(['kategori', 'details.kategori']);
                $notif->update(['pesan_notifikasi' => $notif->buildDefaultMessage()]);

                $totalPenerima++;
                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan data baris ' . ($this->importedCount + 1) . ': ' . $e->getMessage();
            }
        }

        $this->blast->update(['total_penerima' => $totalPenerima]);
    }

    /**
     * Resolve kategori berdasarkan kolom "kategori", fallback ke kategori default request.
     * Kategori baru otomatis dibuat (jenis default: pendapatan, kecuali mengandung kata potongan).
     */
    protected function resolveKategori(?string $namaKategori, ?string $perihal): ?KeuanganKategori
    {
        if ($namaKategori) {
            $kode = $this->normalizeKode($namaKategori);
            if (isset($this->kategoriCache[$kode])) {
                return $this->kategoriCache[$kode];
            }

            $kategori = KeuanganKategori::where('kode', $kode)->first();
            if (! $kategori) {
                $kategori = KeuanganKategori::create([
                    'kode'       => $kode,
                    'nama'       => $namaKategori,
                    'jenis'      => $this->guessJenis($namaKategori) ?: 'pendapatan',
                    'template'   => null,
                    'is_active'  => true,
                    'urutan'     => (int) KeuanganKategori::max('urutan') + 1,
                    'created_by' => $this->userEmail,
                    'updated_by' => $this->userEmail,
                ]);
            }

            return $this->kategoriCache[$kode] = $kategori;
        }

        if ($this->kategoriDefault) {
            return $this->kategoriDefault;
        }

        return null;
    }

    protected function normalizeKode(string $value): string
    {
        $kode = Str::upper(Str::slug($value, '_'));

        return $kode !== '' ? Str::limit($kode, 30, '') : 'LAINNYA';
    }

    protected function guessJenis(string $teks): ?string
    {
        $lower = Str::lower($teks);
        foreach (['potongan', 'potong', 'honor potong', 'pajak', 'iuran', 'denda', 'cicilan'] as $keyword) {
            if (Str::contains($lower, $keyword)) {
                return 'potongan';
            }
        }

        return 'pendapatan';
    }

    protected function resolvePeriode($value, string $tanggalFallback): ?string
    {
        if (empty($value)) {
            return substr($tanggalFallback, 0, 7);
        }

        $raw = trim((string) $value);

        if (preg_match('/^\d{4}-\d{2}$/', $raw)) {
            return $raw;
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}/', $raw)) {
            return substr($raw, 0, 7);
        }

        if (is_numeric($raw)) {
            $parsed = $this->parseDate($raw);
            return $parsed ? substr($parsed, 0, 7) : null;
        }

        try {
            return Carbon::parse($raw)->format('Y-m');
        } catch (\Throwable $e) {
            return null;
        }
    }

    protected function parseDate($value): ?string
    {
        if (empty($value)) {
            return null;
        }

        if (is_numeric($value)) {
            try {
                return Carbon::createFromDate(1900, 1, 1)->addDays($value - 2)->format('Y-m-d');
            } catch (\Throwable $e) {}
        }

        try {
            return Carbon::parse($value)->format('Y-m-d');
        } catch (\Throwable $e) {
            return null;
        }
    }
}
