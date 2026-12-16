<?php

namespace App\Exports;

use App\Models\SatuanKerja;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class SatuanKerjaExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
{
    protected $columns;

    protected $request;

    public function __construct($columns, $request)
    {
        $this->columns = $columns;
        $this->request = $request;
    }

    /**
     * @return \Illuminate\Support\Collection
     */
    public function collection()
    {
        $query = SatuanKerja::with(['kepalaPegawai']); // Eager load kepalaPegawai

        if ($this->request->has('search')) {
            $search = $this->request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('kode', 'like', "%{$search}%")
                    ->orWhere('ibukota', 'like', "%{$search}%");
            });
        }

        return $query->get();
    }

    public function headings(): array
    {
        // Convert column keys to readable headings
        return array_map(function ($col) {
            return ucwords(str_replace('_', ' ', $col));
        }, $this->columns);
    }

    public function map($satuanKerja): array
    {
        $data = [];
        foreach ($this->columns as $col) {
            switch ($col) {
                case 'nama_kepala':
                    $data[] = $satuanKerja->kepalaPegawai->nama ?? '-';
                    break;
                case 'status':
                    $data[] = $satuanKerja->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                default:
                    $data[] = $satuanKerja->$col;
                    break;
            }
        }

        return $data;
    }
}
