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
        Schema::create('rapat_rooms', function (Blueprint $table) {
            $table->id();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->char('slug', 36)->unique();
            $table->string('nama_room', 100);
            $table->string('lokasi', 150)->nullable();
            $table->text('deskripsi')->nullable();
            $table->integer('kapasitas')->nullable();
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
        Schema::dropIfExists('rapat_rooms');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
