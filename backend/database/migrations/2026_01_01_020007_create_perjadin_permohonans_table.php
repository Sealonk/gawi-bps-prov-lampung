<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perjadin_permohonans', function (Blueprint $table) {
            $table->char('id', 36)->primary();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->char('slug', 36)->unique();
            $table->string('judul');
            $table->text('tujuan_kegiatan');
            $table->text('output_kegiatan')->nullable();
            $table->string('sumber_anggaran', 100)->nullable();
            $table->string('kode_anggaran', 100)->nullable();
            $table->string('pembuat_nip_baru', 50)->nullable();
            $table->enum('status', ['draft', 'submit', 'approve', 'reject', 'created'])->default('draft');
            $table->string('submitted_by_nip_baru', 50)->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->string('approved_by_nip_baru', 50)->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->string('generated_by_nip_baru', 50)->nullable();
            $table->timestamp('generated_at')->nullable();
            $table->text('menimbang')->nullable();
            $table->text('mengingat')->nullable();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->onDelete('cascade');
            $table->foreign('pembuat_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
            $table->foreign('submitted_by_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
            $table->foreign('approved_by_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
            $table->foreign('generated_by_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::disableForeignKeyConstraints();
        Schema::dropIfExists('perjadin_permohonans');
        Schema::enableForeignKeyConstraints();
    }
};
