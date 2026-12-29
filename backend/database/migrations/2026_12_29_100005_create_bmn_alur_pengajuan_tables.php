<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Barang per pengajuan, perjalanan posisi (dasar hitungan SLA), riwayat rekanan, dan laporan perpindahan.
     */
    public function up(): void
    {
        if (! Schema::hasTable('bmn_pengajuan_barangs')) {
            Schema::create('bmn_pengajuan_barangs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('bmn_pengajuan_id')->constrained('bmn_pengajuans')->cascadeOnDelete();
                $table->foreignId('bmn_barang_id')->constrained('bmn_barangs')->cascadeOnDelete();
                $table->unsignedSmallInteger('urutan')->default(0);
                $table->string('kondisi_serah', 50)->nullable(); // kondisi saat BAST terbit
                $table->string('kondisi_kembali', 50)->nullable();
                $table->dateTime('dikembalikan_pada')->nullable();

                $table->unique(['bmn_pengajuan_id', 'bmn_barang_id'], 'uq_bmn_pengajuan_barang');
            });
            $this->salinBarangDataLama();
        }

        if (! Schema::hasTable('bmn_pengajuan_logs')) {
            Schema::create('bmn_pengajuan_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('bmn_pengajuan_id')->constrained('bmn_pengajuans')->cascadeOnDelete();
                $table->string('posisi', 30);
                $table->dateTime('pada');
                $table->string('oleh', 150)->nullable();
                $table->foreignId('oleh_id')->nullable()->constrained('users')->nullOnDelete();
                $table->text('catatan')->nullable();
            });
        }

        if (! Schema::hasTable('bmn_pengajuan_rekanans')) {
            Schema::create('bmn_pengajuan_rekanans', function (Blueprint $table) {
                $table->id();
                $table->foreignId('bmn_pengajuan_id')->constrained('bmn_pengajuans')->cascadeOnDelete();
                $table->foreignId('rekanan_id')->constrained('bmn_rekanans')->restrictOnDelete();
                $table->string('nama', 150);
                $table->dateTime('mulai');
                $table->dateTime('selesai')->nullable();
                $table->string('hasil', 50)->nullable();
                $table->text('alasan')->nullable();
            });
        }

        if (! Schema::hasTable('bmn_perpindahans')) {
            Schema::create('bmn_perpindahans', function (Blueprint $table) {
                $table->id();
                $table->foreignId('bmn_barang_id')->constrained('bmn_barangs')->cascadeOnDelete();
                $table->foreignId('asal_ruangan_id')->nullable()->constrained('bmn_ruangans')->nullOnDelete();
                $table->foreignId('tujuan_ruangan_id')->nullable()->constrained('bmn_ruangans')->nullOnDelete();
                $table->string('asal', 150)->nullable();
                $table->string('tujuan', 150);
                $table->text('catatan')->nullable();
                $table->string('metode', 30)->default('manual');
                $table->string('status', 20)->default('menunggu')->index();
                $table->string('pelapor_nama', 150);
                $table->string('pelapor_nip', 50)->nullable();
                $table->foreignId('pelapor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->dateTime('dilaporkan_pada');
                $table->string('diputuskan_oleh', 150)->nullable();
                $table->dateTime('diputuskan_pada')->nullable();
                $table->text('alasan_tolak')->nullable();
                $table->timestamps();
            });
        }
    }

    /** Memindahkan pilihan barang pengajuan lama ke tabel relasi. */
    private function salinBarangDataLama(): void
    {
        DB::table('bmn_pengajuans')->select(['id', 'bmn_barang_id', 'daftar_barang_ids'])->chunkById(200, function ($pengajuans) {
            $pilihan = $pengajuans->mapWithKeys(fn ($p) => [
                $p->id => array_values(array_unique(array_filter(array_map(
                    'intval',
                    [$p->bmn_barang_id, ...(array) json_decode($p->daftar_barang_ids ?? '[]', true)]
                )))),
            ]);
            $ada = DB::table('bmn_barangs')->whereIn('id', $pilihan->flatten())->pluck('id')->flip();

            $baris = $pilihan->flatMap(fn ($ids, $pengajuanId) => collect($ids)
                ->filter(fn ($id) => $ada->has($id))
                ->values()
                ->map(fn ($id, $urutan) => ['bmn_pengajuan_id' => $pengajuanId, 'bmn_barang_id' => $id, 'urutan' => $urutan]));

            if ($baris->isNotEmpty()) {
                DB::table('bmn_pengajuan_barangs')->insert($baris->all());
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bmn_perpindahans');
        Schema::dropIfExists('bmn_pengajuan_rekanans');
        Schema::dropIfExists('bmn_pengajuan_logs');
        Schema::dropIfExists('bmn_pengajuan_barangs');
    }
};
