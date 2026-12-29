<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Metadata berkas modul BMN. Isi berkas disimpan lewat UploaderStorageService.
     */
    public function up(): void
    {
        if (Schema::hasTable('bmn_berkas')) {
            return;
        }

        Schema::create('bmn_berkas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            // Diisi saat berkas dilekatkan ke data (lihat BmnBerkas::KONTEKS_*); null berarti baru diunggah
            $table->string('konteks', 30)->nullable()->index();
            $table->string('path');
            $table->string('nama', 255);
            $table->string('tipe', 100);
            $table->unsignedInteger('ukuran');
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->foreignId('diunggah_oleh_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bmn_berkas');
    }
};
