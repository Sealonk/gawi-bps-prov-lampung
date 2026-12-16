<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bank_accounts', function (Blueprint $table) {
            $table->id();
            $table->char('slug', 36)->unique();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->string('nip_baru', 50)->nullable();
            $table->string('nik_nip', 50)->nullable();
            $table->enum('tipe_pemilik', ['Pegawai', 'Mitra'])->default('Pegawai');
            $table->string('no_rekening', 100);
            $table->string('nama_rekening', 150);
            $table->string('nama_bank', 150);
            $table->boolean('status')->default(true);
            $table->timestamps();

            $table->unique(['nik_nip', 'tipe_pemilik']);
            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bank_accounts');
    }
};
