<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bmn_barangs', function (Blueprint $table) {
            $table->id();
            $table->enum('kategori', ['tik', 'non_tik'])->default('tik')->index();
            $table->string('jenis_bmn', 100)->index(); // Laptop, Camera, Video Conference, Note Book, External, dll
            $table->string('satuan_kerja_kode', 50)->nullable()->index();
            $table->string('kode_barang', 50)->index(); // Kode SIMAK/SAKTI BMN e.g. 3.10.01.02.001
            $table->string('nup', 20)->index(); // Nomor Urut Pendaftaran
            $table->string('nama_barang', 255);
            $table->string('merk', 100)->nullable();
            $table->string('tipe', 150)->nullable(); // Terutama untuk TIK (e.g. ThinkPad T14, Core i7, 16GB)
            $table->enum('kondisi', ['Baik', 'Rusak Ringan', 'Rusak Berat'])->default('Baik')->index();
            $table->date('tanggal_perolehan')->nullable();
            $table->decimal('nilai_perolehan', 18, 2)->default(0);
            
            // Kolom spesifik Non-TIK (bisa juga diisi untuk TIK jika ada)
            $table->string('status_penggunaan', 100)->nullable()->default('Digunakan Sendiri untuk Operasional');
            $table->string('no_psp', 100)->nullable();
            $table->date('tanggal_psp')->nullable();
            
            // Pengguna / Pemegang
            $table->string('nama_pengguna', 150)->nullable(); // Nama pemegang / pengguna barang
            $table->string('pegawai_nip_baru', 50)->nullable()->index();
            
            // BAST (Berita Acara Serah Terima)
            $table->string('bast_nomor', 150)->nullable();
            $table->date('bast_tanggal')->nullable();
            $table->string('bast_file', 255)->nullable();
            
            $table->string('foto_barang', 255)->nullable();
            $table->text('catatan')->nullable();
            
            $table->string('created_by', 100)->nullable();
            $table->string('updated_by', 100)->nullable();
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')
                ->references('kode')
                ->on('satuan_kerjas')
                ->nullOnDelete();

            $table->foreign('pegawai_nip_baru')
                ->references('nip_baru')
                ->on('pegawais')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bmn_barangs');
    }
};
