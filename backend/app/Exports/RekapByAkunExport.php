<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;

/**
 * Export data Rekapitulasi By Akun ke file Excel.
 *
 * Satu sheet dengan header tetap, baris data per kombinasi Satker + Akun,
 * dan satu baris terakhir sebagai total global biaya.
 */
class RekapByAkunExport implements FromArray, ShouldAutoSize, WithHeadings
{
    /**
     * Baris-baris data rekap.
     *
     * @var array<int,array<string,mixed>>
     */
    protected $rows;

    /**
     * Total biaya global untuk seluruh filter.
     *
     * @var float
     */
    protected $summaryTotalBiaya;

    /**
     * @param  array<int,array<string,mixed>>  $rows
     */
    public function __construct(array $rows, float $summaryTotalBiaya)
    {
        $this->rows = $rows;
        $this->summaryTotalBiaya = $summaryTotalBiaya;
    }

    /**
     * Kembalikan data yang akan diisi ke sheet Excel.
     *
     * @return array<int,array<int,mixed>>
     */
    public function array(): array
    {
        $data = [];

        foreach ($this->rows as $row) {
            $data[] = [
                $row['satker_nama'] ?? null,
                $row['kode_akun'] ?? null,
                $row['status_surat_tugas'] == true ? 'Lengkap' : 'Belum Lengkap',
                $row['status_laporan'] == 'finish' ? 'Lengkap' : 'Belum Lengkap',
                $row['status_kwitansi'] == 'Ada' ? 'Lengkap' : 'Belum Lengkap',
                $row['total_biaya'] ?? 0,
                $row['jumlah_jenis_biaya'] ?? 0,
                $row['total_bukti'] ?? 0,
            ];
        }

        $data[] = [
            'TOTAL',
            null,
            null,
            null,
            null,
            $this->summaryTotalBiaya,
            null,
            null,
        ];

        return $data;
    }

    /**
     * Header kolom untuk sheet Excel.
     *
     * @return array<int,string>
     */
    public function headings(): array
    {
        return [
            'Satker',
            'Kode Akun',
            'Surat Tugas',
            'Laporan',
            'Kwitansi',
            'Total Biaya',
            'Jumlah Jenis Biaya',
            'Total Bukti',
        ];
    }
}
