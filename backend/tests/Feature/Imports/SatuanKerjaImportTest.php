<?php

namespace Tests\Feature\Imports;

use App\Imports\SatuanKerjaImport;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SatuanKerjaImportTest extends TestCase
{
    use DatabaseTransactions;

    public function test_import_satuan_kerja_mapping_correct()
    {
        // Simulate rows data matching the user request format:
        // Kode, Nama, Ibukota, Alamat, Kode Pos, Telepon, Email, Website, Kepala ID, Status
        $rows = collect([
            collect([
                'kode' => '1234',
                'nama' => 'BPS Test Import',
                'ibukota' => 'Kota Test',
                'alamat' => 'Jl. Test No. 1',
                'kode_pos' => '12345',
                'telepon' => '021-1234567',
                'email' => 'test@bps.go.id',
                'website' => 'https://test.bps.go.id',
            ]),
        ]);

        $import = new SatuanKerjaImport;
        $import->collection($rows);

        $this->assertDatabaseHas('satuan_kerjas', [
            'kode' => '1234',
            'nama' => 'BPS Test Import',
            'ibukota' => 'Kota Test',
            'alamat' => 'Jl. Test No. 1',
            'kode_pos' => '12345',
            'telepon' => '021-1234567',
            'email' => 'test@bps.go.id',
            'website' => 'https://test.bps.go.id',
            'status' => true,
        ]);
    }
}
