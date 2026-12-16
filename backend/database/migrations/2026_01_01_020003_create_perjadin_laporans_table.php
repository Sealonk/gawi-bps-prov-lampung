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
        Schema::create('perjadin_laporans', function (Blueprint $table) {
            $table->char('id', 36)->primary();
            $table->char('surat_tugas_id', 36)->unique();
            $table->char('slug', 36);
            $table->string('pembuat_laporan_nip_baru', 50)->nullable();
            $table->string('ketua_tim_nip_baru', 50)->nullable();
            $table->text('agenda')->nullable();
            $table->text('daftar_pejabat')->nullable();
            $table->enum('status_laporan', ['draft', 'submit', 'approve', 'reject', 'finish'])->default('draft');
            $table->string('approval_by_nip_baru', 50)->nullable();
            $table->dateTime('approval_at')->nullable();
            $table->string('file_path')->nullable();
            $table->string('kwitansi_path')->nullable();
            $table->timestamps();

            $table->foreign('surat_tugas_id')->references('id')->on('perjadin_surat_tugas')->onDelete('cascade');
            $table->foreign('pembuat_laporan_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
            $table->foreign('ketua_tim_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
            $table->foreign('approval_by_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        Schema::dropIfExists('perjadin_laporans');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
