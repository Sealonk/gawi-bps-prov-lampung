<?php

namespace App\Services\BMN;

use App\Imports\BmnBarangImport;
use App\Models\BmnBarang;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;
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
            if (DB::transactionLevel() > 0) {
                DB::rollBack();
            }
            throw $e;
        }
    }

    /**
     * Buat file template Excel standar untuk import Master Data BMN.
     * Menjaga satu sheet & nama header eksisting agar tetap kompatibel dengan BmnBarangImport.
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

        foreach ($headers as $index => $header) {
            $colLetter = Coordinate::stringFromColumnIndex($index + 1);
            $sheet->setCellValue($colLetter . '1', $header);
            $sheet->getStyle($colLetter . '1')->getFont()->setBold(true);
            $sheet->getStyle($colLetter . '1')->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setARGB('FFD9E1F2');
            $sheet->getStyle($colLetter . '1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        }

        $samples = [
            ['tik', 'MESIN PERALATAN KHUSUS TIK', '1800', '3100102002', '1', 'Laptop Operasional', 'Lenovo', 'ThinkPad T14', 'Baik', '2024-05-15', 18500000, 'Digunakan Sendiri untuk Operasional', '279 TAHUN 2024', '2024-06-01', 'Ahmad Fauzi, S.Stat.', 'BAST/1800/2024/001'],
            ['non_tik', 'MESIN PERALATAN NON TIK', '1800', '3030301072', '2', 'Global Positioning System', 'Magellan', 'Triton 2000', 'Rusak Berat', '2018-12-24', 2376000, 'Digunakan Sendiri untuk Operasional', '306/PB/2018', '2018-12-26', '', ''],
        ];

        $stringColumns = ['C', 'D', 'E', 'J', 'M', 'N', 'P'];
        $rowIdx = 2;
        foreach ($samples as $row) {
            foreach ($row as $index => $val) {
                $colLetter = Coordinate::stringFromColumnIndex($index + 1);
                $cell = $colLetter . $rowIdx;
                if ($colLetter === 'K') {
                    $sheet->setCellValue($cell, (float) $val);
                    $sheet->getStyle($cell)->getNumberFormat()->setFormatCode('#,##0');
                } elseif (in_array($colLetter, $stringColumns, true)) {
                    $this->setSafeString($sheet, $cell, $val);
                } else {
                    $this->setSafeString($sheet, $cell, $val);
                }
            }
            $rowIdx++;
        }

        $lastCol = Coordinate::stringFromColumnIndex(count($headers));
        $sheet->freezePane('A2');
        $sheet->setAutoFilter("A1:{$lastCol}1");

        for ($i = 1; $i <= count($headers); $i++) {
            $sheet->getColumnDimension(Coordinate::stringFromColumnIndex($i))->setAutoSize(true);
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'template_master_bmn_');
        (new Xlsx($spreadsheet))->save($tempFile);
        $spreadsheet->disconnectWorksheets();
        unset($spreadsheet);

        return $tempFile;
    }

    /**
     * Ekspor daftar aset BMN ke file Excel (.xlsx) dengan filter sinkron terhadap BmnBarangService.
     */
    public function exportMasterToExcel(array $filters, array $scope): string
    {
        $query = BmnBarang::with(['satuanKerja', 'pegawai']);

        $sertakanDihapus = filter_var($filters['sertakan_dihapus'] ?? false, FILTER_VALIDATE_BOOLEAN);
        if (! $sertakanDihapus) {
            $query->aktif();
        }

        if (! empty($filters['kategori']) && in_array($filters['kategori'], ['tik', 'non_tik'], true)) {
            $query->where('kategori', $filters['kategori']);
        }

        if (! empty($filters['jenis_bmn'])) {
            $query->where('jenis_bmn', trim((string) $filters['jenis_bmn']));
        }

        if (! empty($scope['effective_satker'])) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        if (! empty($filters['kondisi']) && in_array($filters['kondisi'], ['Baik', 'Rusak Ringan', 'Rusak Berat'], true)) {
            $query->where('kondisi', $filters['kondisi']);
        }

        if (! empty($filters['status_penggunaan'])) {
            $status = trim((string) $filters['status_penggunaan']);
            $query->where('status_penggunaan', 'like', "%{$status}%");
        }

        if (! empty($filters['tahun']) && is_numeric($filters['tahun'])) {
            $query->whereYear('tanggal_perolehan', (int) $filters['tahun']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('nama_barang', 'like', "%{$search}%")
                    ->orWhere('kode_barang', 'like', "%{$search}%")
                    ->orWhere('nup', 'like', "%{$search}%")
                    ->orWhere('qr_token', 'like', "%{$search}%")
                    ->orWhere('merk', 'like', "%{$search}%")
                    ->orWhere('tipe', 'like', "%{$search}%")
                    ->orWhere('nama_pengguna', 'like', "%{$search}%")
                    ->orWhere('lokasi_ruangan', 'like', "%{$search}%")
                    ->orWhere('no_psp', 'like', "%{$search}%")
                    ->orWhere('bast_nomor', 'like', "%{$search}%")
                    ->orWhereHas('satuanKerja', function ($sq) use ($search) {
                        $sq->where('nama', 'like', "%{$search}%")
                            ->orWhere('kode', 'like', "%{$search}%");
                    });
            });
        }

        $items = $query->orderBy('kategori')->orderBy('kode_barang')->orderBy('nup')->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Data Inventaris BMN');

        // Kolom A–R dipertahankan identik, kolom S–Y menambahkan field pendukung terbaru
        $headers = [
            'No', 'Kategori', 'Jenis BMN', 'Kode Satker', 'Nama Satker',
            'Kode Barang', 'NUP', 'Kode QR', 'Nama Barang', 'Merk', 'Tipe',
            'Kondisi', 'Tanggal Perolehan', 'Nilai Perolehan', 'Status Penggunaan',
            'No PSP', 'Nama Pemegang', 'Nomor BAST', 'Tanggal PSP',
            'NIP Pemegang', 'Lokasi / Ruangan', 'Tanggal BAST',
            'Tanggal Penghapusan', 'No SK Penghapusan', 'Catatan',
        ];

        foreach ($headers as $index => $header) {
            $colLetter = Coordinate::stringFromColumnIndex($index + 1);
            $sheet->setCellValue($colLetter . '1', $header);
            $sheet->getStyle($colLetter . '1')->getFont()->setBold(true);
            $sheet->getStyle($colLetter . '1')->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setARGB('FFD9E1F2');
            $sheet->getStyle($colLetter . '1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        }

        $rowIdx = 2;
        foreach ($items as $idx => $item) {
            $namaSatker = $item->nama_satker ?? $item->satuanKerja?->nama ?? '';
            $namaPemegang = $item->nama_pemegang ?? $item->pegawai?->nama_lengkap ?? $item->nama_pengguna ?? '';

            $sheet->setCellValue("A{$rowIdx}", $idx + 1);
            $this->setSafeString($sheet, "B{$rowIdx}", strtoupper((string) $item->kategori));
            $this->setSafeString($sheet, "C{$rowIdx}", $item->jenis_bmn);
            $this->setSafeString($sheet, "D{$rowIdx}", $item->satuan_kerja_kode);
            $this->setSafeString($sheet, "E{$rowIdx}", $namaSatker);
            $this->setSafeString($sheet, "F{$rowIdx}", $item->kode_barang);
            $this->setSafeString($sheet, "G{$rowIdx}", $item->nup);
            $this->setSafeString($sheet, "H{$rowIdx}", $item->qr_token);
            $this->setSafeString($sheet, "I{$rowIdx}", $item->nama_barang);
            $this->setSafeString($sheet, "J{$rowIdx}", $item->merk);
            $this->setSafeString($sheet, "K{$rowIdx}", $item->tipe);
            $this->setSafeString($sheet, "L{$rowIdx}", $item->kondisi);
            $this->setSafeString($sheet, "M{$rowIdx}", $this->formatDateValue($item->tanggal_perolehan));

            if ($item->nilai_perolehan !== null && $item->nilai_perolehan !== '') {
                $sheet->setCellValue("N{$rowIdx}", (float) $item->nilai_perolehan);
                $sheet->getStyle("N{$rowIdx}")->getNumberFormat()->setFormatCode(NumberFormat::FORMAT_NUMBER_COMMA_SEPARATED1);
            } else {
                $this->setSafeString($sheet, "N{$rowIdx}", '');
            }

            $this->setSafeString($sheet, "O{$rowIdx}", $item->status_penggunaan);
            $this->setSafeString($sheet, "P{$rowIdx}", $item->no_psp);
            $this->setSafeString($sheet, "Q{$rowIdx}", $namaPemegang);
            $this->setSafeString($sheet, "R{$rowIdx}", $item->bast_nomor);
            $this->setSafeString($sheet, "S{$rowIdx}", $this->formatDateValue($item->tanggal_psp));
            $this->setSafeString($sheet, "T{$rowIdx}", $item->pegawai_nip_baru);
            $this->setSafeString($sheet, "U{$rowIdx}", $item->lokasi_ruangan);
            $this->setSafeString($sheet, "V{$rowIdx}", $this->formatDateValue($item->bast_tanggal));
            $this->setSafeString($sheet, "W{$rowIdx}", $this->formatDateValue($item->tanggal_penghapusan));
            $this->setSafeString($sheet, "X{$rowIdx}", $item->nomor_sk_penghapusan);
            $this->setSafeString($sheet, "Y{$rowIdx}", $item->catatan);
            $rowIdx++;
        }

        $lastCol = Coordinate::stringFromColumnIndex(count($headers));
        $sheet->freezePane('A2');
        $sheet->setAutoFilter("A1:{$lastCol}1");

        for ($i = 1; $i <= count($headers); $i++) {
            $sheet->getColumnDimension(Coordinate::stringFromColumnIndex($i))->setAutoSize(true);
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'export_bmn_');
        (new Xlsx($spreadsheet))->save($tempFile);
        $spreadsheet->disconnectWorksheets();
        unset($spreadsheet);

        return $tempFile;
    }

    private function setSafeString($sheet, string $cell, mixed $value): void
    {
        $sheet->setCellValueExplicit($cell, $value === null ? '' : (string) $value, DataType::TYPE_STRING);
    }

    private function formatDateValue(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '';
        }
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d');
        }
        return substr((string) $value, 0, 10);
    }
}