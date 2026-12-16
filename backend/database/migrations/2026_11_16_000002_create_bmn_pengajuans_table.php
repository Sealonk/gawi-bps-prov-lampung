<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bmn_pengajuans', function (Blueprint $table) {
            $table->id();
            $table->string('nomor_pengajuan', 50)->unique();
            $table->enum('kategori', ['tik', 'non_tik'])->default('tik')->index();
            $table->enum('jenis_pengajuan', [
                'peminjaman',       // Peminjaman / Penggunaan Sementara
                'penyerahan',       // Penyerahan / Penetapan Pemegang Tetap (BAST)
                'pemeliharaan',     // Pemeliharaan / Perbaikan BMN Rusak
                'pengadaan_baru'    // Usulan Kebutuhan / Pengadaan Baru
            ])->default('peminjaman')->index();

            $table->foreignId('bmn_barang_id')->nullable()->constrained('bmn_barangs')->nullOnDelete();
            $table->string('satuan_kerja_kode', 50)->nullable()->index();
            $table->string('nama_barang', 255);
            $table->string('jenis_bmn', 100)->nullable();
            $table->string('merk_tipe', 150)->nullable();
            $table->integer('jumlah')->default(1);

            $table->string('pemohon_nama', 150);
            $table->string('pemohon_nip_baru', 50)->nullable()->index();
            $table->string('pemohon_email', 100)->nullable();

            $table->text('keperluan'); // Keterangan keperluan / rincian kerusakan / alasan pengajuan
            $table->date('tanggal_mulai')->nullable();
            $table->date('tanggal_selesai')->nullable();

            $table->enum('status', [
                'draf',
                'menunggu_persetujuan',
                'disetujui',
                'ditolak',
                'selesai'
            ])->default('menunggu_persetujuan')->index();

            $table->text('catatan_admin')->nullable();
            $table->string('disetujui_oleh', 100)->nullable();
            $table->dateTime('disetujui_pada')->nullable();

            $table->string('file_lampiran', 255)->nullable();
            $table->string('bast_file', 255)->nullable();

            $table->string('created_by', 100)->nullable();
            $table->string('updated_by', 100)->nullable();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')
                ->references('kode')
                ->on('satuan_kerjas')
                ->nullOnDelete();

            $table->foreign('pemohon_nip_baru')
                ->references('nip_baru')
                ->on('pegawais')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bmn_pengajuans');
    }
};
