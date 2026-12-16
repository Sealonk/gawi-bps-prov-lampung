<?php

namespace App\Exports;

use App\Models\Pok;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class PokExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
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
        $query = Pok::with('satuanKerja');

        if ($this->request) {
            // Add filters here based on request if needed, matching Controller's index
            if ($this->request->filled('satuan_kerja_kode')) {
                $query->where('satuan_kerja_kode', $this->request->satuan_kerja_kode);
            }
            if ($this->request->filled('tahun_anggaran')) {
                $query->where('tahun_anggaran', $this->request->tahun_anggaran);
            }
            // ... other filters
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

    public function map($pok): array
    {
        $data = [];
        foreach ($this->columns as $column) {
            switch ($column) {
                case 'satuan_kerja':
                    $data[] = $pok->satuanKerja->kode ?? '-';
                    break;
                default:
                    $data[] = $pok->$column;
                    break;
            }
        }

        return $data;
    }
}
