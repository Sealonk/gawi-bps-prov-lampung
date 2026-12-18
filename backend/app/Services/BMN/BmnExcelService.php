<?php

namespace App\Services\BMN;

use App\Imports\BmnBarangImport;
use App\Models\BmnBarang;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class BmnExcelService
{
    /**
     * Proses import Excel master data BMN dalam transaksi database.
     */
    public function importMasterBarang(UploadedFile $file, ?string $actorEmail, ?string $forcedSatker): array
    {
        DB::beginTransaction();

        try {
            $import = new BmnBarangImport($actorEmail, $forcedSatker);
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();

                return [
                    'success' => false,
                    'errors'  => $import->errors,
                ];
            }

            DB::commit();

            return [
                'success'  => true,
                'inserted' => $import->importedCount,
                'updated'  => $import->updatedCount,
            ];
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Buat file template Excel standar untuk import Master Data BMN.
     */
    public function buildMasterTemplateFile(): string
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Template Master BMN');

        $headers = [
            'kategori', 'jenis_bmn', 'kode_satker', 'kode_barang', 'nup',
            'nama_barang', 'merk', 'tipe', 'kondisi', 'tanggal_perolehan',
            'nilai_perolehan', 'status_penggunaan', 'no_psp', 'tanggal_psp',
            'nama_pemegang', 'bast',
        ];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col . '1', $header);
            $sheet->getStyle($col . '1')->getFont()->setBold(true);
            $sheet->getStyle($col . '1')->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setARGB('FFD9E1F2');
            $sheet->getStyle($col . '1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $col++;
        }

        $samples = [
            ['tik', 'MESIN PERALATAN KHUSUS TIK', '1800', '3100102002', '1', 'Laptop Operasional', 'Lenovo', 'ThinkPad T14', 'Baik', '2024-05-15', 18500000, 'Digunakan Sendiri untuk Operasional', '279 TAHUN 2024', '2024-06-01', 'Ahmad Fauzi, S.Stat.', 'BAST/1800/2024/001'],
            ['non_tik', 'MESIN PERALATAN NON TIK', '1800', '3030301072', '2', 'Global Positioning System', 'Magellan', 'Triton 2000', 'Rusak Berat', '2018-12-24', 2376000, 'Digunakan Sendiri untuk Operasional', '306/PB/2018', '2018-12-26', '', ''],
        ];

        $rowIdx = 2;
        foreach ($samples as $row) {
            $col = 'A';
            foreach ($row as $val) {
                if (in_array($col, ['C', 'D', 'E'], true)) {
                    $sheet->setCellValueExplicit($col . $rowIdx, (string) $val, DataType::TYPE_STRING);
                } else {
                    $sheet->setCellValue($col . $rowIdx, $val);
                }
                $col++;
            }
            $rowIdx++;
        }

        foreach (range('A', 'P') as $colId) {
            $sheet->getColumnDimension($colId)->setAutoSize(true);
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'template_master_bmn_');
        (new Xlsx($spreadsheet))->save($tempFile);

        return $tempFile;
    }

    /**
     * Ekspor daftar aset BMN ke file Excel (.xlsx).
     */
    public function exportMasterToExcel(array $filters, array $scope): string
    {
        $query = BmnBarang::with(['satuanKerja', 'pegawai']);

        if (empty($filters['sertakan_dihapus'])) {
            $query->aktif();
        }
        if (! empty($filters['kategori'])) {
            $query->where('kategori', $filters['kategori']);
        }
        if (! empty($scope['effective_satker'])) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }
        if (! empty($filters['kondisi'])) {
            $query->where('kondisi', $filters['kondisi']);
        }

        $items = $query->orderBy('kategori')->orderBy('kode_barang')->orderBy('nup')->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Data Inventaris BMN');

        $headers = [
            'No', 'Kategori', 'Jenis BMN', 'Kode Satker', 'Nama Satker',
            'Kode Barang', 'NUP', 'Kode QR', 'Nama Barang', 'Merk', 'Tipe',
            'Kondisi', 'Tanggal Perolehan', 'Nilai Perolehan', 'Status Penggunaan',
            'No PSP', 'Nama Pemegang', 'Nomor BAST',
        ];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col . '1', $header);
            $sheet->getStyle($col . '1')->getFont()->setBold(true);
            $col++;
        }

        $rowIdx = 2;
        foreach ($items as $idx => $item) {
            $sheet->setCellValue("A{$rowIdx}", $idx + 1);
            $sheet->setCellValue("B{$rowIdx}", strtoupper($item->kategori));
            $sheet->setCellValue("C{$rowIdx}", $item->jenis_bmn);
            $sheet->setCellValueExplicit("D{$rowIdx}", (string) $item->satuan_kerja_kode, DataType::TYPE_STRING);
            $sheet->setCellValue("E{$rowIdx}", $item->nama_satker);
            $sheet->setCellValueExplicit("F{$rowIdx}", (string) $item->kode_barang, DataType::TYPE_STRING);
            $sheet->setCellValueExplicit("G{$rowIdx}", (string) $item->nup, DataType::TYPE_STRING);
            $sheet->setCellValue("H{$rowIdx}", $item->qr_token);
            $sheet->setCellValue("I{$rowIdx}", $item->nama_barang);
            $sheet->setCellValue("J{$rowIdx}", $item->merk);
            $sheet->setCellValue("K{$rowIdx}", $item->tipe);
            $sheet->setCellValue("L{$rowIdx}", $item->kondisi);
            $sheet->setCellValue("M{$rowIdx}", $item->tanggal_perolehan?->format('Y-m-d'));
            $sheet->setCellValue("N{$rowIdx}", $item->nilai_perolehan);
            $sheet->setCellValue("O{$rowIdx}", $item->status_penggunaan);
            $sheet->setCellValue("P{$rowIdx}", $item->no_psp);
            $sheet->setCellValue("Q{$rowIdx}", $item->nama_pemegang);
            $sheet->setCellValue("R{$rowIdx}", $item->bast_nomor);
            $rowIdx++;
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'export_bmn_');
        (new Xlsx($spreadsheet))->save($tempFile);

        return $tempFile;
    }
}