<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithColumnFormatting;
use Maatwebsite\Excel\Concerns\WithHeadings;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;

/**
 * Export data Rekapitulasi By Pegawai ke file Excel.
 *
 * Menyajikan total biaya per pegawai per bulan (Jan–Des) dan total per pegawai,
 * dengan satu baris terakhir berisi total per bulan dan total keseluruhan.
 */
class RekapByPegawaiExport implements FromArray, ShouldAutoSize, WithColumnFormatting, WithHeadings
{
    /**
     * Baris-baris data rekap per pegawai.
     *
     * @var array<int,array<string,mixed>>
     */
    protected $rows;

    /**
     * Total biaya semua pegawai.
     *
     * @var float
     */
    protected $summaryTotalBiaya;

    /**
     * Total biaya per bulan (1–12).
     *
     * @var array<int,float>
     */
    protected $summaryTotalPerBulan;

    /**
     * @param  array<int,array<string,mixed>>  $rows
     * @param  array<int,float>  $summaryTotalPerBulan
     */
    public function __construct(array $rows, float $summaryTotalBiaya, array $summaryTotalPerBulan)
    {
        $this->rows = $rows;
        $this->summaryTotalBiaya = $summaryTotalBiaya;
        $this->summaryTotalPerBulan = $summaryTotalPerBulan;
    }

    /**
     * Kembalikan data yang akan diisi ke sheet Excel.
     *
     * @return array<int,array<int,mixed>>
     */
    public function array(): array
    {
        $data = [];

        foreach ($this->rows as $index => $row) {
            $bulan = $row['bulan'] ?? [];

            $data[] = [
                $index + 1,
                $row['pegawai_nama'] ?? null,
                isset($row['pegawai_nip']) ? ''.$row['pegawai_nip'] : null,
                $row['satker_nama'] ?? null,
                $bulan[1] ?? 0,
                $bulan[2] ?? 0,
                $bulan[3] ?? 0,
                $bulan[4] ?? 0,
                $bulan[5] ?? 0,
                $bulan[6] ?? 0,
                $bulan[7] ?? 0,
                $bulan[8] ?? 0,
                $bulan[9] ?? 0,
                $bulan[10] ?? 0,
                $bulan[11] ?? 0,
                $bulan[12] ?? 0,
                $row['total_biaya'] ?? 0,
            ];
        }

        $data[] = [
            'TOTAL',
            null,
            null,
            null,
            $this->summaryTotalPerBulan[1] ?? 0,
            $this->summaryTotalPerBulan[2] ?? 0,
            $this->summaryTotalPerBulan[3] ?? 0,
            $this->summaryTotalPerBulan[4] ?? 0,
            $this->summaryTotalPerBulan[5] ?? 0,
            $this->summaryTotalPerBulan[6] ?? 0,
            $this->summaryTotalPerBulan[7] ?? 0,
            $this->summaryTotalPerBulan[8] ?? 0,
            $this->summaryTotalPerBulan[9] ?? 0,
            $this->summaryTotalPerBulan[10] ?? 0,
            $this->summaryTotalPerBulan[11] ?? 0,
            $this->summaryTotalPerBulan[12] ?? 0,
            $this->summaryTotalBiaya,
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
            'No',
            'Nama Pegawai',
            'NIP',
            'Satuan Kerja',
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'Mei',
            'Jun',
            'Jul',
            'Agu',
            'Sep',
            'Okt',
            'Nov',
            'Des',
            'Total',
        ];
    }

    /**
     * Format kolom agar NIP diperlakukan sebagai teks oleh Excel.
     *
     * @return array<string,string>
     */
    public function columnFormats(): array
    {
        return [
            'C' => NumberFormat::FORMAT_TEXT,
        ];
    }
}
