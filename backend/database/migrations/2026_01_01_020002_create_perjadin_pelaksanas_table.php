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
        Schema::create('perjadin_surat_tugas_pelaksanas', function (Blueprint $table) {
            $table->id();
            $table->char('surat_tugas_id', 36);
            $table->string('nip_nik', 50)->nullable();
            $table->string('tipe_pelaksana', 20)->default('Organik'); // Organik atau Mitra
            $table->string('jabatan')->nullable();
            $table->string('pangkat_golongan')->nullable();
            $table->string('satuan_kerja_kode', 10)->nullable();
            $table->boolean('is_ketua_tim')->default(false);
            $table->boolean('status_kehadiran')->default(0);
            $table->text('keterangan')->nullable();
            $table->timestamps();

            $table->foreign('surat_tugas_id')->references('id')->on('perjadin_surat_tugas')->onDelete('cascade');
            $table->index('nip_nik');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('perjadin_surat_tugas_pelaksanas');
    }
};
