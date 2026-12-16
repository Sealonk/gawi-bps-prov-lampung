<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('keuangan_notifikasi_details', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('keuangan_notifikasi_id')->index();
            $table->unsignedBigInteger('kategori_id')->nullable()->index();
            $table->string('label', 150)->nullable();
            $table->decimal('nominal', 18, 2)->default(0);
            $table->string('keterangan', 255)->nullable();
            $table->timestamps();

            $table->foreign('keuangan_notifikasi_id')
                ->references('id')
                ->on('keuangan_notifikasis')
                ->cascadeOnDelete();

            $table->foreign('kategori_id')
                ->references('id')
                ->on('keuangan_kategoris')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('keuangan_notifikasi_details');
    }
};
