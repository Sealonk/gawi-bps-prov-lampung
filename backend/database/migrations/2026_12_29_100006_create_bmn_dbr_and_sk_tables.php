<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Snapshot Daftar Barang Ruangan (DBR) per periode dan SK penghapusan kolektif.
     */
    public function up(): void
    {
        if (! Schema::hasTable('bmn_dbr_snapshots')) {
            Schema::create('bmn_dbr_snapshots', function (Blueprint $table) {
                $table->id();
                $table->foreignId('ruangan_id')->constrained('bmn_ruangans')->restrictOnDelete();
                $table->string('periode', 7); // YYYY-T1 sampai YYYY-T4, atau YYYY-MM
                $table->unsignedInteger('total');
                $table->json('barangs'); // salinan baris saat dikunci, tidak mengikuti perubahan barang
                $table->foreignUuid('pdf_berkas_id')->nullable()->constrained('bmn_berkas')->nullOnDelete();
                $table->dateTime('pdf_diunggah_pada')->nullable();
                $table->string('dibuat_oleh', 150)->nullable();
                $table->dateTime('dibuat_pada');
                $table->timestamps();

                $table->unique(['ruangan_id', 'periode'], 'uq_bmn_snapshot_periode');
            });
        }

        if (! Schema::hasTable('bmn_sk_penghapusans')) {
            Schema::create('bmn_sk_penghapusans', function (Blueprint $table) {
                $table->id();
                $table->string('satuan_kerja_kode', 50);
                $table->string('nomor_sk', 150)->unique();
                $table->date('tanggal_sk');
                $table->foreignUuid('dokumen_berkas_id')->nullable()->constrained('bmn_berkas')->nullOnDelete();
                $table->string('status', 20)->default('draf')->index();
                $table->string('dibuat_oleh', 150)->nullable();
                $table->string('diselesaikan_oleh', 150)->nullable();
                $table->dateTime('diselesaikan_pada')->nullable();
                $table->timestamps();

                $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->restrictOnDelete();
            });
        }

        if (! Schema::hasTable('bmn_sk_penghapusan_barangs')) {
            Schema::create('bmn_sk_penghapusan_barangs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('sk_penghapusan_id')->constrained('bmn_sk_penghapusans')->cascadeOnDelete();
                $table->foreignId('bmn_barang_id')->constrained('bmn_barangs')->restrictOnDelete();

                $table->unique(['sk_penghapusan_id', 'bmn_barang_id'], 'uq_bmn_sk_barang');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('bmn_sk_penghapusan_barangs');
        Schema::dropIfExists('bmn_sk_penghapusans');
        Schema::dropIfExists('bmn_dbr_snapshots');
    }
};
