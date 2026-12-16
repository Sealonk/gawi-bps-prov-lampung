<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perjadin_permohonan_pelaksanas', function (Blueprint $table) {
            $table->id();
            $table->char('permohonan_id', 36);
            $table->unsignedInteger('block_index')->default(0);
            $table->string('nip_nik', 50)->nullable();
            $table->string('tipe_pelaksana', 20)->default('Organik'); // Organik atau Mitra
            $table->string('jabatan')->nullable();
            $table->string('pangkat_golongan')->nullable();
            $table->string('satuan_kerja_kode', 10)->nullable();
            $table->boolean('is_ketua_tim')->default(false);
            $table->date('tgl_berangkat');
            $table->date('tgl_pulang');
            $table->text('lokasi_tujuan');
            $table->timestamps();

            $table->foreign('permohonan_id')->references('id')->on('perjadin_permohonans')->onDelete('cascade');
            $table->index('nip_nik');
        });
    }

    public function down(): void
    {
        Schema::disableForeignKeyConstraints();
        Schema::dropIfExists('perjadin_permohonan_pelaksanas');
        Schema::enableForeignKeyConstraints();
    }
};
