<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dokumen_surat_kodes', function (Blueprint $table) {
            $table->id();
            $table->string('kode_tk1', 20);
            $table->string('kode_tk2', 20);
            $table->string('nama_tk2', 255);
            $table->string('kode_tk3', 20);
            $table->string('nama_tk3', 255);
            $table->timestamps();

            $table->index('kode_tk1');
            $table->index('kode_tk2');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dokumen_surat_kodes');
    }
};
