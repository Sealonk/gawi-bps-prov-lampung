<?php

namespace App\Exports;

use App\Models\User;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class UserExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
{
    protected $columns;

    protected $request;

    public function __construct($columns = [], ?Request $request = null)
    {
        $this->columns = $columns;
        $this->request = $request;
    }

    public function collection()
    {
        $query = User::with(['satuanKerja', 'pegawai', 'roles']);

        // Exclude Superadmin (specific email and role)
        $superadminEmail = config('app.superadmin_email');
        $superadminRoles = explode(',', config('app.superadmin_roles'));

        $query->where('email', '!=', $superadminEmail)
            ->whereDoesntHave('roles', function ($q) use ($superadminRoles) {
                $q->whereIn('name', $superadminRoles)
                    ->orWhere('name', 'like', '%superadmin%');
            });

        if ($this->request) {
            if ($this->request->has('search')) {
                $search = $this->request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($this->request->has('status')) {
                $query->where('status', $this->request->status);
            }

            if ($this->request->has('satuan_kerja_kode')) {
                $query->where('satuan_kerja_kode', $this->request->satuan_kerja_kode);
            }
        }

        return $query->get();
    }

    public function headings(): array
    {
        $headers = [];
        foreach ($this->columns as $column) {
            $headers[] = ucwords(str_replace('_', ' ', $column));
        }

        return $headers;
    }

    public function map($user): array
    {
        $data = [];
        foreach ($this->columns as $column) {
            switch ($column) {
                case 'nama_pegawai':
                case 'pegawai':
                    $data[] = $user->pegawai?->nama ?? '-';
                    break;
                case 'satuan_kerja_nama':
                    $data[] = $user->satuanKerja?->nama ?? '-';
                    break;
                case 'status':
                    $data[] = $user->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                case 'roles':
                    $data[] = $user->roles->pluck('name')->implode(', ');
                    break;
                default:
                    $data[] = $user->$column;
                    break;
            }
        }

        return $data;
    }
}
