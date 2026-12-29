<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const FOREIGN = ['ruangan_id', 'foto_berkas_id', 'nota_berkas_id', 'asal_pengajuan_id'];

    /**
     * Lima status kondisi, relasi ruangan dan berkas, serta penanda usulan penghapusan.
     */
    public function up(): void
    {
        Schema::table('bmn_barangs', function (Blueprint $table) {
            // ENUM lama hanya memuat 3 nilai; daftar nilai sah kini dijaga validasi aplikasi
            $table->string('kondisi', 50)->default('Baik')->change();

            if (! Schema::hasColumn('bmn_barangs', 'ruangan_id')) {
                $table->foreignId('ruangan_id')->nullable()->after('lokasi_ruangan')
                    ->constrained('bmn_ruangans')->nullOnDelete();
                $table->text('spesifikasi')->nullable()->after('tipe');
                $table->string('nama_lain', 255)->nullable()->after('spesifikasi');
                $table->json('software')->nullable()->after('nama_lain');
                $table->foreignUuid('foto_berkas_id')->nullable()->after('foto_barang')
                    ->constrained('bmn_berkas')->nullOnDelete();
                $table->foreignUuid('nota_berkas_id')->nullable()->after('foto_berkas_id')
                    ->constrained('bmn_berkas')->nullOnDelete();
                $table->foreignId('asal_pengajuan_id')->nullable()->after('nota_berkas_id')
                    ->constrained('bmn_pengajuans')->nullOnDelete();
                $table->boolean('terkunci')->default(false)->after('nomor_sk_penghapusan');
                $table->string('usulan_penghapusan_oleh', 150)->nullable()->after('terkunci');
                $table->dateTime('usulan_penghapusan_pada')->nullable()->after('usulan_penghapusan_oleh');

                $table->index(['satuan_kerja_kode', 'terkunci', 'kategori'], 'idx_bmn_satker_kunci_kategori');
            }
        });

        // Barang yang sudah tercatat dihapuskan sebelum migrasi ini ikut dikunci
        DB::table('bmn_barangs')
            ->where(fn ($q) => $q->whereNotNull('tanggal_penghapusan')->orWhere('status_penggunaan', 'like', '%Dihapuskan%'))
            ->update(['terkunci' => true]);
    }

    public function down(): void
    {
        // ENUM lama tidak mengenal dua status "Baik - ...", jadi dikembalikan ke padanannya di SAKTI
        DB::table('bmn_barangs')->where('kondisi', 'like', 'Baik -%')->update(['kondisi' => 'Baik']);

        Schema::table('bmn_barangs', function (Blueprint $table) {
            foreach (self::FOREIGN as $kolom) {
                $table->dropForeign([$kolom]);
            }
        });

        Schema::table('bmn_barangs', function (Blueprint $table) {
            // Index dilepas sesudah index tunggal satker tersedia untuk foreign key-nya
            $table->dropIndex('idx_bmn_satker_kunci_kategori');
            $table->dropColumn([
                ...self::FOREIGN,
                'spesifikasi', 'nama_lain', 'software', 'terkunci', 'usulan_penghapusan_oleh', 'usulan_penghapusan_pada',
            ]);
            $table->enum('kondisi', ['Baik', 'Rusak Ringan', 'Rusak Berat'])->default('Baik')->change();
        });
    }
};
