<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menambahkan kolom foto_url pada tabel pegawais untuk menyimpan URL foto dari API Wawai.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('pegawais', 'foto_url')) {
            Schema::table('pegawais', function (Blueprint $table) {
                $table->text('foto_url')->nullable()->after('nomor_hp');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('pegawais', 'foto_url')) {
            Schema::table('pegawais', function (Blueprint $table) {
                $table->dropColumn('foto_url');
            });
        }
    }
};
