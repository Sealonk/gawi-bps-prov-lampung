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
        Schema::create('perjadin_jabatans', function (Blueprint $table) {
            $table->id();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->year('tahun');
            $table->string('nip_kpa')->nullable();
            $table->string('nip_ppk_ppis')->nullable();
            $table->string('nip_ppk_dukman')->nullable();
            $table->string('nip_bendahara_pengeluaran')->nullable();
            $table->text('catatan')->nullable();
            $table->boolean('status')->default(true);
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('perjadin_jabatans');
    }
};
