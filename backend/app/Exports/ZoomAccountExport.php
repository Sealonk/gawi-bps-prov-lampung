<?php

namespace App\Exports;

use App\Models\ZoomAccount;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class ZoomAccountExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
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
        $query = ZoomAccount::with(['satuanKerja']);

        if ($this->request) {
            if ($this->request->has('search')) {
                $search = $this->request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('nama_akun', 'like', "%{$search}%")
                        ->orWhere('email_akun', 'like', "%{$search}%");
                });
            }

            if ($this->request->has('satuan_kerja_kode')) {
                $query->where('satuan_kerja_kode', $this->request->satuan_kerja_kode);
            }

            if ($this->request->has('status')) {
                $query->where('status', $this->request->status);
            }
        }

        return $query->get();
    }

    public function headings(): array
    {
        // Map columns to headers
        $headers = [];
        foreach ($this->columns as $column) {
            $headers[] = ucwords(str_replace('_', ' ', $column));
        }

        return $headers;
    }

    public function map($zoomAccount): array
    {
        $data = [];
        foreach ($this->columns as $column) {
            switch ($column) {
                case 'nama_satuan_kerja':
                    $data[] = $zoomAccount->satuanKerja->nama ?? '-';
                    break;
                case 'status':
                    $data[] = $zoomAccount->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                default:
                    $data[] = $zoomAccount->$column;
                    break;
            }
        }

        return $data;
    }
}
