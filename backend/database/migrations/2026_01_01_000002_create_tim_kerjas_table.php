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
        Schema::create('tim_kerjas', function (Blueprint $table) {
            $table->id();
            $table->integer('tahun');
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->string('kode', 50);
            $table->string('ketua_nip_baru', 50)->nullable();
            $table->char('slug', 36)->unique();
            $table->string('nama');
            $table->string('akronim', 100)->nullable();
            $table->boolean('status')->default(true);
            $table->timestamps();

            $table->index('kode');
            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        Schema::dropIfExists('tim_kerjas');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
