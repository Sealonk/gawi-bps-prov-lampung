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
        Schema::create('perjadin_surat_tugas', function (Blueprint $table) {
            $table->char('id', 36)->primary();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->char('permohonan_id', 36)->nullable();
            $table->char('slug', 36)->unique();
            $table->string('no_surat', 100)->index();
            $table->dateTime('tgl_surat');
            $table->string('judul');
            $table->text('tujuan_kegiatan');
            $table->text('output_kegiatan');
            $table->text('deskripsi')->nullable();
            $table->text('lokasi_tujuan');
            $table->date('tgl_berangkat');
            $table->date('tgl_pulang');
            $table->integer('lama_hari')->virtualAs('DATEDIFF(tgl_pulang, tgl_berangkat) + 1');
            $table->string('sumber_anggaran', 100)->nullable();
            $table->string('kode_anggaran', 100)->nullable();
            $table->string('file_path')->nullable();
            $table->string('pembuat_nip_baru', 50)->nullable();
            $table->boolean('status')->default(true);
            $table->string('public_token', 32)->nullable()->unique();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->onDelete('cascade');
            $table->foreign('pembuat_nip_baru')->references('nip_baru')->on('pegawais')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::disableForeignKeyConstraints();
        Schema::dropIfExists('perjadin_surat_tugas');
        Schema::enableForeignKeyConstraints();
    }
};
