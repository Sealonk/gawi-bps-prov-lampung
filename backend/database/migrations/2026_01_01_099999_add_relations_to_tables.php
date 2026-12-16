<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('satuan_kerjas', function (Blueprint $table) {
            $table->foreign('kepala_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
        });

        Schema::table('tim_kerjas', function (Blueprint $table) {
            $table->foreign('ketua_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
        });

        Schema::table('perjadin_surat_tugas', function (Blueprint $table) {
            $table->foreign('permohonan_id')->references('id')->on('perjadin_permohonans')->onDelete('set null');
        });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // FKs may have been dropped by later migrations (e.g., natural key conversion).
        // Use disableForeignKeyConstraints to safely drop tables without FK errors.
        Schema::disableForeignKeyConstraints();

        $tables = ['satuan_kerjas', 'tim_kerjas'];
        foreach ($tables as $table) {
            $existing = DB::select("
                SELECT CONSTRAINT_NAME 
                FROM information_schema.TABLE_CONSTRAINTS 
                WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = ? 
                AND CONSTRAINT_TYPE = 'FOREIGN KEY'
            ", [$table]);

            foreach ($existing as $fk) {
                try {
                    DB::statement("ALTER TABLE `{$table}` DROP FOREIGN KEY `{$fk->CONSTRAINT_NAME}`");
                } catch (\Exception $e) {
                    // Ignore if FK doesn't exist
                }
            }
        }

        Schema::enableForeignKeyConstraints();
    }
};
