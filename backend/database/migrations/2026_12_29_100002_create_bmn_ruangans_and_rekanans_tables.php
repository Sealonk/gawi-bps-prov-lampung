<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Master ruangan (dasar DBR dan QR pintu) serta master rekanan perbaikan.
     */
    public function up(): void
    {
        if (! Schema::hasTable('bmn_ruangans')) {
            Schema::create('bmn_ruangans', function (Blueprint $table) {
                $table->id();
                $table->string('satuan_kerja_kode', 50);
                $table->string('kode', 30);
                $table->string('nama', 100);
                $table->unsignedSmallInteger('lantai')->nullable();
                $table->string('penanggung_jawab_nama', 150)->nullable();
                $table->string('penanggung_jawab_nip', 50)->nullable();
                $table->boolean('is_gudang')->default(false);
                $table->boolean('aktif')->default(true);
                // Token acak pada QR pintu untuk halaman DBR tanpa login
                $table->string('token_publik', 64)->unique();
                $table->string('created_by', 100)->nullable();
                $table->string('updated_by', 100)->nullable();
                $table->timestamps();

                $table->unique(['satuan_kerja_kode', 'kode'], 'uq_bmn_ruangan_kode');
                $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->restrictOnDelete();
            });
        }

        if (! Schema::hasTable('bmn_rekanans')) {
            Schema::create('bmn_rekanans', function (Blueprint $table) {
                $table->id();
                $table->string('satuan_kerja_kode', 50);
                $table->string('nama', 150);
                $table->string('bidang', 150)->nullable();
                $table->string('kontak', 150)->nullable();
                $table->string('telepon', 30)->nullable();
                $table->string('alamat', 255)->nullable();
                $table->boolean('aktif')->default(true);
                $table->string('created_by', 100)->nullable();
                $table->string('updated_by', 100)->nullable();
                $table->timestamps();

                $table->unique(['satuan_kerja_kode', 'nama'], 'uq_bmn_rekanan_nama');
                $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->restrictOnDelete();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('bmn_rekanans');
        Schema::dropIfExists('bmn_ruangans');
    }
};
