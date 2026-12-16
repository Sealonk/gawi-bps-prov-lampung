<?php

namespace App\Exports;

use App\Models\BankAccount;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class BankAccountExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
{
    protected $columns;

    protected $request;

    public function __construct($columns, $request)
    {
        $this->columns = $columns;
        $this->request = $request;
    }

    public function collection()
    {
        $query = BankAccount::query();

        if (isset($this->request['search'])) {
            $search = $this->request['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nip_baru', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%")
                    ->orWhere('no_rekening', 'like', "%{$search}%")
                    ->orWhere('nama_rekening', 'like', "%{$search}%")
                    ->orWhere('nama_bank', 'like', "%{$search}%");
            });
        }

        if (isset($this->request['status'])) {
            $query->where('status', (bool) $this->request['status']);
        }

        if (isset($this->request['tipe_pemilik'])) {
            $query->where('tipe_pemilik', $this->request['tipe_pemilik']);
        }

        return $query->get();
    }

    public function headings(): array
    {
        return array_map(function ($col) {
            return ucwords(str_replace('_', ' ', $col));
        }, $this->columns);
    }

    public function map($bankAccount): array
    {
        $data = [];
        foreach ($this->columns as $col) {
            switch ($col) {
                case 'status':
                    $data[] = $bankAccount->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                case 'nik_nip':
                    $data[] = $bankAccount->nik_nip ?? $bankAccount->nip_baru ?? '-';
                    break;
                case 'nama_satuan_kerja':
                    $data[] = $bankAccount->satuanKerja->nama ?? '-';
                    break;
                default:
                    $data[] = $bankAccount->$col;
                    break;
            }
        }

        return $data;
    }
}
