<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configs', function (Blueprint $table) {
            $table->id();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->string('key', 100);
            $table->json('value')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();

            $table->unique(['satuan_kerja_kode', 'key']);
            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('configs');
    }
};
