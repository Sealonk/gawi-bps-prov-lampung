<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('keuangan_notifikasis', function (Blueprint $table) {
            $table->id();
            $table->string('batch_id', 60)->nullable()->index();
            $table->string('satuan_kerja_kode', 50)->nullable()->index();

            // Identitas Penerima
            $table->string('nama_penerima', 150);
            $table->string('nip_nik', 50)->nullable()->index();
            $table->string('no_hp', 30);
            $table->string('email', 100)->nullable();

            // Rincian Pembayaran / Keuangan
            $table->string('perihal', 255);
            $table->decimal('nominal', 18, 2)->default(0);
            $table->string('nama_bank', 50)->nullable();
            $table->string('no_rekening', 50)->nullable();
            $table->date('tanggal_transfer')->nullable();
            $table->text('keterangan')->nullable();
            $table->text('pesan_notifikasi')->nullable();

            // Status Pengiriman Notifikasi
            $table->enum('status', ['pending', 'terkirim', 'gagal'])->default('pending')->index();
            $table->dateTime('dikirim_pada')->nullable();
            $table->string('dikirim_oleh', 100)->nullable();
            $table->text('response_log')->nullable();

            $table->string('created_by', 100)->nullable();
            $table->string('updated_by', 100)->nullable();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')
                ->references('kode')
                ->on('satuan_kerjas')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('keuangan_notifikasis');
    }
};
