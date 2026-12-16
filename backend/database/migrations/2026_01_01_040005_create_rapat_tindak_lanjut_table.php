<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rapat_tindak_lanjut', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rapat_booking_id')->constrained('rapat_bookings')->cascadeOnDelete();
            $table->text('uraian');
            $table->string('penanggung_jawab_nip_baru', 50)->nullable();
            $table->date('deadline')->nullable();
            $table->enum('status', ['belum', 'sedang', 'selesai'])->default('belum');
            $table->integer('progress')->default(0);
            $table->text('catatan')->nullable();

            $table->enum('approval_status', ['menunggu', 'disetujui', 'ditolak'])->default('menunggu');
            $table->text('approval_reason')->nullable();
            $table->string('approved_by_nip_baru', 50)->nullable();
            $table->timestamp('approved_at')->nullable();

            $table->timestamps();

            $table->foreign('penanggung_jawab_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
            $table->foreign('approved_by_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rapat_tindak_lanjut');
    }
};
