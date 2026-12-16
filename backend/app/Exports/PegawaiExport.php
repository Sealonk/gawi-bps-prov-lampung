<?php

namespace App\Exports;

use App\Models\Pegawai;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class PegawaiExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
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
        $query = Pegawai::with(['satuanKerja', 'timKerja']);

        if (isset($this->request['search'])) {
            $search = $this->request['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nip_baru', 'like', "%{$search}%")
                    ->orWhere('email_bps', 'like', "%{$search}%");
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

    public function map($pegawai): array
    {
        $data = [];
        foreach ($this->columns as $col) {
            switch ($col) {
                case 'nama_satuan_kerja':
                    $data[] = $pegawai->satuanKerja->nama ?? '-';
                    break;
                case 'nama_tim_kerja':
                    $data[] = $pegawai->timKerja->nama ?? '-';
                    break;
                case 'status':
                    $data[] = $pegawai->status ? 'Aktif' : 'Tidak Aktif';
                    break;
                default:
                    $data[] = $pegawai->$col;
                    break;
            }
        }

        return $data;
    }
}
