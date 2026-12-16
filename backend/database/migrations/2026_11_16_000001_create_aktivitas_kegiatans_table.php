<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Token acak untuk QR Code halaman publik aktivitas pegawai
        Schema::table('pegawais', function (Blueprint $table) {
            $table->string('aktivitas_token', 40)->nullable()->unique()->after('slug');
        });

        // Kegiatan lain yang diinput manual (cuti, WFH, kegiatan lapangan, dll)
        Schema::create('aktivitas_kegiatans', function (Blueprint $table) {
            $table->id();
            $table->char('slug', 36)->unique();
            $table->string('nip_baru', 50);
            $table->string('jenis', 30)->default('lainnya'); // cuti, wfh, lapangan, pelatihan, lainnya
            $table->string('judul', 200);
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai');
            $table->time('waktu_mulai')->nullable();
            $table->time('waktu_selesai')->nullable();
            $table->string('lokasi', 200)->nullable();
            $table->text('keterangan')->nullable();
            $table->string('pembuat_nip_baru', 50)->nullable();
            $table->timestamps();

            $table->index('nip_baru');
            $table->index(['tanggal_mulai', 'tanggal_selesai']);
            $table->foreign('nip_baru')->references('nip_baru')->on('pegawais')->cascadeOnDelete();
            $table->foreign('pembuat_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aktivitas_kegiatans');
        Schema::table('pegawais', function (Blueprint $table) {
            $table->dropColumn('aktivitas_token');
        });
    }
};
