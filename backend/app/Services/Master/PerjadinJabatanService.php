<?php

namespace App\Services\Master;

use App\Imports\PerjadinJabatanImport;
use App\Models\PerjadinJabatan;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Response;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/**
 * Service untuk mengelola logika bisnis Master Jabatan Perjadin.
 */
class PerjadinJabatanService
{
    /**
     * Mengambil daftar jabatan perjadin dengan filter dan paginasi.
     */
    public function getList(Request $request)
    {
        $query = PerjadinJabatan::with(['satuanKerja', 'kpa', 'ppkPpis', 'ppkDukman', 'bendahara']);

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('tahun')) {
            $query->where('tahun', $request->tahun);
        }

        $perPage = $request->query('per_page', 10);

        return $query->latest()->paginate($perPage);
    }

    /**
     * Menyimpan data jabatan perjadin baru.
     */
    public function create(array $data): PerjadinJabatan
    {
        return PerjadinJabatan::create(array_merge($data, ['status' => true]));
    }

    /**
     * Menemukan jabatan perjadin berdasarkan ID.
     */
    public function findById(string $id): ?PerjadinJabatan
    {
        return PerjadinJabatan::with(['satuanKerja', 'kpa', 'ppkPpis', 'ppkDukman', 'bendahara'])->find($id);
    }

    /**
     * Memperbarui jabatan perjadin.
     */
    public function update(PerjadinJabatan $jabatan, array $data): PerjadinJabatan
    {
        $jabatan->update(array_merge($data, ['status' => true]));

        return $jabatan;
    }

    /**
     * Menghapus jabatan perjadin.
     */
    public function delete(PerjadinJabatan $jabatan): bool
    {
        return $jabatan->delete();
    }

    /**
     * Stream CSV export.
     */
    public function exportCsv()
    {
        $data = PerjadinJabatan::with(['satuanKerja'])->get();
        $csvHeader = ['ID', 'Kode Satker', 'Satuan Kerja', 'Tahun', 'NIP KPA', 'NIP PPK', 'NIP Bendahara', 'Catatan', 'Status'];

        $callback = function () use ($data, $csvHeader) {
            $file = fopen('php://output', 'w');
            fputcsv($file, $csvHeader);

            foreach ($data as $item) {
                fputcsv($file, [
                    $item->id,
                    $item->satuanKerja->kode ?? '-',
                    $item->satuanKerja->nama ?? '-',
                    $item->tahun,
                    $item->nip_kpa,
                    $item->nip_ppk_ppis,
                    $item->nip_bendahara_pengeluaran,
                    $item->catatan,
                    $item->status ? 'Aktif' : 'Non-aktif',
                ]);
            }
            fclose($file);
        };

        return Response::stream($callback, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename=perjadin_jabatans.csv',
        ]);
    }

    /**
     * Mengimpor data jabatan dari file Excel.
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new PerjadinJabatanImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();

                return [
                    'success' => false,
                    'message' => 'Gagal import data. Terdapat kesalahan validasi.',
                    'errors' => $import->errors,
                ];
            }

            DB::commit();

            return [
                'success' => true,
                'message' => 'Import berhasil. '.$import->importedCount.' data diproses.',
            ];
        } catch (Exception $e) {
            DB::rollBack();

            return [
                'success' => false,
                'message' => 'Gagal import data: '.$e->getMessage(),
            ];
        }
    }

    /**
     * Mengunduh template Excel.
     */
    public function generateTemplateDownload()
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();

        $headers = [
            'Kode Satuan Kerja',
            'Tahun',
            'NIP KPA',
            'NIP PPK PPIS',
            'NIP PPK Dukman',
            'NIP Bendahara Pengeluaran',
        ];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col.'1', $header);
            $sheet->getStyle($col.'1')->getFont()->setBold(true);
            $col++;
        }

        $exampleRow = [
            '12345',
            '2026',
            '123456789012345678',
            '123456789012345678',
            '123456789012345678',
            '123456789012345678',
        ];

        $col = 'A';
        foreach ($exampleRow as $value) {
            $sheet->setCellValue($col.'2', $value);
            $col++;
        }

        $sheet->getColumnDimension('A')->setWidth(20);
        $sheet->getColumnDimension('B')->setWidth(10);
        $sheet->getColumnDimension('C')->setWidth(22);
        $sheet->getColumnDimension('D')->setWidth(22);
        $sheet->getColumnDimension('E')->setWidth(22);
        $sheet->getColumnDimension('F')->setWidth(25);

        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'template_jabatan_');
        $writer->save($tempFile);

        return response()->download($tempFile, 'Template_Import_Jabatan_Perjadin.xlsx')->deleteFileAfterSend(true);
    }
}
