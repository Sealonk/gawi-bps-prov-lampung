<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('rapat_booking_pesertas')) {
            return;
        }

        // Hapus foreign key nip_baru -> pegawais agar NIK mitra/stakeholder tidak gagal insert
        $driver = DB::getDriverName();
        if ($driver === 'mysql') {
            $fkExists = DB::selectOne(
                "SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
                 WHERE TABLE_SCHEMA = DATABASE()
                   AND TABLE_NAME = 'rapat_booking_pesertas'
                   AND COLUMN_NAME = 'nip_baru'
                   AND REFERENCED_TABLE_NAME IS NOT NULL"
            );

            if ($fkExists && ! empty($fkExists->CONSTRAINT_NAME)) {
                DB::statement("ALTER TABLE `rapat_booking_pesertas` DROP FOREIGN KEY `{$fkExists->CONSTRAINT_NAME}`");
            }

            // Ubah kategori dari enum('bps','non_bps') menjadi VARCHAR(30) agar mendukung 'stakeholder'
            DB::statement("ALTER TABLE `rapat_booking_pesertas` MODIFY `kategori` VARCHAR(30) NOT NULL DEFAULT 'bps'");
        } else {
            Schema::table('rapat_booking_pesertas', function (Blueprint $table) {
                $table->string('kategori', 30)->default('bps')->change();
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('rapat_booking_pesertas')) {
            return;
        }

        DB::table('rapat_booking_pesertas')
            ->where('kategori', 'stakeholder')
            ->update(['kategori' => 'non_bps']);

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE `rapat_booking_pesertas` MODIFY `kategori` ENUM('bps', 'non_bps') NOT NULL DEFAULT 'bps'");
        }
    }
};
