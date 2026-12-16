<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dokumens', function (Blueprint $table) {
            $table->id();
            $table->string('nomor', 100)->nullable();
            $table->unsignedInteger('nomor_urut');
            $table->char('sisip', 1)->nullable();
            $table->date('tanggal');
            $table->string('judul');
            $table->enum('jenis', [
                'surat-masuk',
                'surat-keluar',
                'sertifikat',
                'penghargaan',
                'laporan',
                'nota-dinas',
                'memo',
                'sop',
                'koperasi',
                'dwp',
                'fp-bos',
            ]);
            $table->string('satuan_kerja_kode', 10);
            $table->year('tahun');
            $table->json('detail')->nullable();
            $table->unsignedBigInteger('kode_surat_id')->nullable();
            $table->enum('status', ['draft', 'proses', 'approved', 'final', 'rejected'])->default('draft');
            $table->boolean('ettd')->default(false);
            $table->string('file_word')->nullable();
            $table->string('file_pdf')->nullable();
            $table->string('verified_by')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->text('catatan_verifikasi')->nullable();
            $table->string('disposisi')->nullable();
            $table->string('created_by');
            $table->timestamps();

            $table->index('jenis');
            $table->index('satuan_kerja_kode');
            $table->index('tahun');
            $table->index('status');
            $table->index(['jenis', 'tahun', 'satuan_kerja_kode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dokumens');
    }
};
