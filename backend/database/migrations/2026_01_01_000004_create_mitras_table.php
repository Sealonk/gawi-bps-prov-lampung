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
        Schema::create('mitras', function (Blueprint $table) {
            $table->id();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->char('slug', 36);
            $table->string('nama');
            $table->string('nik_nip', 50)->nullable()->unique();
            $table->string('jabatan')->nullable();
            $table->boolean('status')->default(true);
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        Schema::dropIfExists('mitras');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
