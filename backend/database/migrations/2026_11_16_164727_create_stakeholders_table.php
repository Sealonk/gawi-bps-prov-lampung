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
        Schema::create('stakeholders', function (Blueprint $table) {
            $table->id();
            $table->char('slug', 36)->unique();
            $table->string('nama');
            $table->string('nama_gelar')->nullable();
            $table->string('nip', 50)->nullable()->comment('NIP ASN Pemda / Instansi Luar jika ada');
            $table->enum('jenis_kelamin', ['L', 'P'])->default('L');
            
            // Instansi Dinas & Kategori Wilayah
            $table->string('nama_instansi')->comment('Contoh: Bappeda Provinsi Lampung, Diskominfotik');
            $table->string('tingkat_daerah', 30)->default('pemprov')->comment('pemprov, pemkab_pemkot, instansi_vertikal_lain, akademisi, lainnya');
            
            // Jabatan & Kepangkatan
            $table->string('jabatan')->nullable();
            $table->string('golongan_pangkat', 100)->nullable();
            
            // Kontak untuk Notifikasi WhatsApp & Undangan Rapat
            $table->string('nomor_hp', 30)->nullable();
            $table->string('email', 150)->nullable();
            
            // Status & Keterangan
            $table->boolean('status')->default(true);
            $table->text('keterangan')->nullable();
            $table->timestamps();

            $table->index('nama');
            $table->index('nip');
            $table->index('nama_instansi');
            $table->index('tingkat_daerah');
            $table->index('nomor_hp');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stakeholders');
    }
};
