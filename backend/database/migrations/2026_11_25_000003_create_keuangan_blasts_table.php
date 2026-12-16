<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('keuangan_blasts', function (Blueprint $table) {
            $table->id();
            $table->string('batch_id', 60)->unique();
            $table->unsignedBigInteger('kategori_id')->nullable()->index();
            $table->char('periode', 7)->nullable()->index(); // YYYY-MM
            $table->enum('mode', ['kategori', 'rekap'])->default('kategori');
            $table->unsignedInteger('total_penerima')->default(0);
            $table->string('created_by', 100)->nullable();
            $table->timestamps();

            $table->foreign('kategori_id')
                ->references('id')
                ->on('keuangan_kategoris')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('keuangan_blasts');
    }
};
