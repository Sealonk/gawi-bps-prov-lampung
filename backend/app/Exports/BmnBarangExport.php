<?php

namespace App\Exports;

use App\Models\BmnBarang;
use App\Support\Bmn\BmnPresenter;
use Illuminate\Database\Eloquent\Builder;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use PhpOffice\PhpSpreadsheet\Cell\StringValueBinder;

/**
 * Ekspor Data Master Barang. Dibaca per potongan lewat FromQuery agar memori tetap kecil,
 * dan semua teks ditulis apa adanya supaya isian berawalan "=" tidak dijalankan sebagai rumus.
 */
class BmnBarangExport extends StringValueBinder implements FromQuery, WithColumnWidths, WithCustomValueBinder, WithHeadings, WithMapping
{
    public function __construct(private readonly Builder $query)
    {
        $this->setNumericConversion(false);
    }

    public function query(): Builder
    {
        return $this->query->select([
            'id', 'satuan_kerja_kode', 'kategori', 'jenis_bmn', 'kode_barang', 'nup', 'nama_barang', 'merk', 'tipe', 'spesifikasi', 'nama_lain',
            'kondisi', 'tanggal_perolehan', 'nilai_perolehan', 'nama_pengguna', 'pegawai_nip_baru', 'lokasi_ruangan', 'status_penggunaan', 'qr_token',
        ])->orderBy('id');
    }

    public function headings(): array
    {
        return [
            'Satker', 'Kategori', 'Tipe / Jenis', 'Kode Barang', 'NUP', 'Nama Barang', 'Merk', 'Model / Seri', 'Spesifikasi', 'Nama Lain', 'Kondisi',
            'Tanggal Perolehan', 'Harga Perolehan', 'Pemegang', 'NIP Pemegang', 'Lokasi', 'Status Pemakaian', 'Kode QR',
        ];
    }

    /** @param  BmnBarang  $b */
    public function map($b): array
    {
        return [
            $b->satuan_kerja_kode, $b->kategori === 'tik' ? 'TIK' : 'Non-TIK', $b->jenis_bmn, $b->kode_barang, BmnPresenter::nup($b->nup),
            $b->nama_barang, $b->merk, $b->tipe, $b->spesifikasi, $b->nama_lain, $b->kondisi, $b->tanggal_perolehan?->toDateString(), $b->nilai_perolehan,
            $b->nama_pengguna, $b->pegawai_nip_baru, $b->lokasi_ruangan, $b->status_penggunaan, $b->qr_token,
        ];
    }

    public function columnWidths(): array
    {
        return ['A' => 9, 'B' => 10, 'C' => 15, 'D' => 14, 'E' => 8, 'F' => 34, 'G' => 15, 'H' => 20, 'I' => 30, 'J' => 20, 'K' => 26, 'L' => 17, 'M' => 17, 'N' => 28, 'O' => 21, 'P' => 28, 'Q' => 32, 'R' => 18];
    }
}
