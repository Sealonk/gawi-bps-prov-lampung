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
        Schema::create('poks', function (Blueprint $table) {
            $table->id();
            $table->year('tahun_anggaran');
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->string('kode_program');
            $table->text('nama_program');
            $table->string('kode_kegiatan');
            $table->text('nama_kegiatan');
            $table->string('kode_output')->nullable();
            $table->text('nama_output')->nullable();
            $table->string('kode_sub_output')->nullable();
            $table->text('nama_sub_output')->nullable();
            $table->string('kode_komponen');
            $table->text('nama_komponen');
            $table->string('kode_sub_komponen')->nullable();
            $table->text('nama_sub_komponen')->nullable();
            $table->string('kode_akun')->nullable();
            $table->text('nama_akun')->nullable();
            $table->text('detil')->nullable();
            $table->string('full_code')->nullable();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('poks');
    }
};
