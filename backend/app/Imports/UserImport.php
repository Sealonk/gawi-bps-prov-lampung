<?php

namespace App\Imports;

use App\Models\Pegawai;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class UserImport implements ToCollection, WithChunkReading, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function chunkSize(): int
    {
        return 100;
    }

    public function collection(Collection $rows)
    {
        set_time_limit(0);

        $superadminEmail = config('app.superadmin_email');
        $superadminRoles = explode(',', config('app.superadmin_roles'));

        $defaultPasswordHash = Hash::make('password');

        // 1. Validate all rows first
        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;

            if ($row->get('email') === $superadminEmail) {
                $this->errors[] = "Baris $rowNumber: Email Superadmin tidak boleh di-import/update.";

                continue;
            }

            $rolesInput = $row->get('roles');
            if (! empty($rolesInput)) {
                $roleNames = array_map('trim', explode(',', $rolesInput));
                if (array_intersect($roleNames, $superadminRoles)) {
                    $this->errors[] = "Baris $rowNumber: Role Superadmin tidak boleh diberikan via import.";

                    continue;
                }
            }

            $validator = Validator::make($row->toArray(), [
                'username' => 'nullable|string|max:100',
                'email' => 'required|email|max:255',
                'password' => 'nullable|string|min:8',
                'status' => 'nullable|in:aktif,tidak aktif,1,0,true,false',
                'roles' => 'nullable|string',
                'kode_satuan_kerja' => 'nullable|exists:satuan_kerjas,kode',
            ], [
                'email.required' => "Baris $rowNumber: Email wajib diisi.",
                'email.email' => "Baris $rowNumber: Format Email tidak valid.",
                'kode_satuan_kerja.exists' => "Baris $rowNumber: Kode Satuan Kerja tidak ditemukan.",
            ]);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $error) {
                    $this->errors[] = $error;
                }
            }
        }

        if (count($this->errors) > 0) {
            return;
        }

        // 2. Process data
        foreach ($rows as $row) {
            $email = trim($row->get('email'));

            // Find Satuan Kerja Kode
            $satuanKerjaKode = null;
            $kodeInput = $row->get('kode_satuan_kerja');
            if (! empty($kodeInput)) {
                $satker = \App\Models\SatuanKerja::where('kode', trim($kodeInput))->first();
                if ($satker) {
                    $satuanKerjaKode = $satker->kode;
                }
            }

            // Fallback: Find Pegawai by email_bps to get satuan_kerja_kode
            if (empty($satuanKerjaKode)) {
                $pegawai = Pegawai::where('email_bps', $email)->first();
                if ($pegawai) {
                    $satuanKerjaKode = $pegawai->satuan_kerja_kode;
                }
            }

            // Normalize Status
            $status = true;
            $statusInput = $row->get('status');
            if (isset($statusInput)) {
                $statusStr = strtolower((string) $statusInput);
                if (in_array($statusStr, ['tidak aktif', '0', 'false'])) {
                    $status = false;
                }
            }

            // Derive username from email if not provided
            $username = $row->get('username');
            if (empty($username)) {
                $username = explode('@', $email)[0];
            }

            $user = User::where('email', $email)->first();

            if ($user) {
                $dataToUpdate = [
                    'username' => $username,
                    'satuan_kerja_kode' => $satuanKerjaKode,
                    'status' => $status,
                ];

                $passwordInput = $row->get('password');
                if (! empty($passwordInput)) {
                    $dataToUpdate['password'] = Hash::make($passwordInput);
                }

                $user->update($dataToUpdate);
            } else {
                $passwordInput = $row->get('password');
                if (empty($passwordInput) || $passwordInput === 'password') {
                    $password = $defaultPasswordHash;
                } else {
                    $password = Hash::make($passwordInput);
                }

                $user = User::create([
                    'email' => $email,
                    'username' => $username,
                    'slug' => (string) Str::uuid(),
                    'satuan_kerja_kode' => $satuanKerjaKode,
                    'password' => $password,
                    'status' => $status,
                ]);
            }

            // Handle Roles
            $rolesInput = $row->get('roles');
            if (! empty($rolesInput)) {
                $roleNames = array_map('trim', explode(',', $rolesInput));
                if (method_exists($user, 'syncRoles')) {
                    $user->syncRoles($roleNames);
                }
            }

            $this->importedCount++;
        }
    }
}
