<?php

namespace App\Exports;

use App\Models\Mitra;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class MitraExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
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
        $query = Mitra::with(['satuanKerja']);

        if (isset($this->request['search'])) {
            $search = $this->request['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%");
            });
        }

        if (isset($this->request['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $this->request['satuan_kerja_kode']);
        }

        return $query->get();
    }

    public function headings(): array
    {
        return array_map(function ($col) {
            return ucwords(str_replace('_', ' ', $col));
        }, $this->columns);
    }

    public function map($mitra): array
    {
        $data = [];
        foreach ($this->columns as $col) {
            switch ($col) {
                case 'nama_satuan_kerja':
                    $data[] = $mitra->satuanKerja->nama ?? '-';
                    break;
                case 'status':
                    $data[] = $mitra->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                default:
                    $data[] = $mitra->$col;
                    break;
            }
        }

        return $data;
    }
}
