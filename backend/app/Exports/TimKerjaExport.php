<?php

namespace App\Exports;

use App\Models\TimKerja;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class TimKerjaExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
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
        $query = TimKerja::with(['satuanKerja', 'ketuaPegawai']);

        // 1. Terapkan Filter Pencarian (sama seperti Controller)
        if ($this->request->has('search')) {
            $search = $this->request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('kode', 'like', "%{$search}%")
                    ->orWhere('akronim', 'like', "%{$search}%");
            });
        }

        if ($this->request->has('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $this->request->satuan_kerja_kode);
        }

        if ($this->request->has('tahun')) {
            $query->where('tahun', $this->request->tahun);
        }

        return $query->get();
    }

    public function headings(): array
    {
        // Ubah key kolom menjadi format Judul (misal: satuan_kerja_kode -> Satuan Kerja Kode)
        // Atau mapping manual jika perlu nama khusus
        return array_map(function ($col) {
            if ($col === 'satuan_kerja') {
                return 'Satuan Kerja';
            }

            return ucwords(str_replace('_', ' ', $col));
        }, $this->columns);
    }

    public function map($timKerja): array
    {
        $data = [];
        foreach ($this->columns as $col) {
            switch ($col) {
                case 'satuan_kerja':
                    $data[] = $timKerja->satuanKerja->kode ?? '-';
                    break;
                case 'ketua_tim':
                    $data[] = $timKerja->ketuaPegawai->nama ?? '-';
                    break;
                case 'status':
                    $data[] = $timKerja->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                default:
                    $data[] = $timKerja->$col;
                    break;
            }
        }

        return $data;
    }
}
