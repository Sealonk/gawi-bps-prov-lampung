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
        Schema::create('perjadin_rincian_biayas', function (Blueprint $table) {
            $table->id();
            $table->char('laporan_id', 36);
            $table->unsignedBigInteger('pelaksana_id');
            $table->string('jenis_biaya')->nullable();
            $table->integer('jumlah')->default(0);
            $table->decimal('satuan', 15, 2)->default(0);
            $table->decimal('biaya', 15, 2)->default(0);
            $table->text('keterangan')->nullable();
            $table->text('bukti_file')->nullable();
            $table->enum('created_category', ['reguler', 'keuangan'])->nullable();
            $table->boolean('status')->default(false);
            $table->timestamps();

            $table->foreign('laporan_id')->references('id')->on('perjadin_laporans')->onDelete('cascade');
            $table->foreign('pelaksana_id')->references('id')->on('perjadin_surat_tugas_pelaksanas')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('perjadin_rincian_biayas');
    }
};
