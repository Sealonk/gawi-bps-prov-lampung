<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('bank_accounts')) {
            return;
        }

        // Ubah tipe_pemilik dari ENUM('Pegawai','Mitra') menjadi VARCHAR(30) agar mendukung 'Stakeholder'
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE `bank_accounts` MODIFY `tipe_pemilik` VARCHAR(30) NOT NULL DEFAULT 'Pegawai'");
        } else {
            Schema::table('bank_accounts', function (Blueprint $table) {
                $table->string('tipe_pemilik', 30)->default('Pegawai')->change();
            });
        }

        if (! Schema::hasColumn('bank_accounts', 'stakeholder_id')) {
            Schema::table('bank_accounts', function (Blueprint $table) {
                $table->foreignId('stakeholder_id')
                    ->nullable()
                    ->after('nik_nip')
                    ->constrained('stakeholders')
                    ->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('bank_accounts')) {
            return;
        }

        if (Schema::hasColumn('bank_accounts', 'stakeholder_id')) {
            Schema::table('bank_accounts', function (Blueprint $table) {
                $table->dropConstrainedForeignId('stakeholder_id');
            });
        }

        DB::table('bank_accounts')
            ->where('tipe_pemilik', 'Stakeholder')
            ->delete();

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE `bank_accounts` MODIFY `tipe_pemilik` ENUM('Pegawai', 'Mitra') NOT NULL DEFAULT 'Pegawai'");
        }
    }
};
