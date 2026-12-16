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
        Schema::create('perjadin_laporan_fotos', function (Blueprint $table) {
            $table->id();
            $table->char('laporan_id', 36);
            $table->string('file_path');
            $table->string('caption')->nullable();
            $table->timestamps();

            $table->foreign('laporan_id')->references('id')->on('perjadin_laporans')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('perjadin_laporan_fotos');
    }
};
