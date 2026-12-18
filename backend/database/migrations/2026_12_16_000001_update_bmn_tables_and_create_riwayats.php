<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Jalankan migrasi pembaruan tabel BMN dan pembuatan tabel riwayat kondisi/mutasi.
     */
    public function up(): void
    {
        Schema::table('bmn_barangs', function (Blueprint $table) {
            if (! Schema::hasColumn('bmn_barangs', 'qr_token')) {
                $table->string('qr_token', 32)->nullable()->unique()->after('nup');
            }
            if (! Schema::hasColumn('bmn_barangs', 'lokasi_ruangan')) {
                $table->string('lokasi_ruangan', 150)->nullable()->after('nama_pengguna');
            }
            if (! Schema::hasColumn('bmn_barangs', 'tanggal_penghapusan')) {
                $table->date('tanggal_penghapusan')->nullable()->after('bast_file');
            }
            if (! Schema::hasColumn('bmn_barangs', 'nomor_sk_penghapusan')) {
                $table->string('nomor_sk_penghapusan', 150)->nullable()->after('tanggal_penghapusan');
            }
            if (! Schema::hasColumn('bmn_barangs', 'deleted_at')) {
                $table->softDeletes();
            }

            $table->index(['satuan_kerja_kode', 'kode_barang', 'nup'], 'idx_bmn_natural_key');
        });

        Schema::create('bmn_barang_riwayats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bmn_barang_id')->constrained('bmn_barangs')->cascadeOnDelete();
            $table->foreignId('bmn_pengajuan_id')->nullable()->constrained('bmn_pengajuans')->nullOnDelete();
            $table->string('jenis_aktivitas', 50); // registrasi_awal, kondisi_berkala, mutasi_pemegang, peminjaman, pengembalian, pemeliharaan, penghapusan
            $table->string('kondisi_sebelum', 30)->nullable();
            $table->string('kondisi_sesudah', 30);
            $table->string('status_penggunaan_sebelum', 100)->nullable();
            $table->string('status_penggunaan_sesudah', 100)->nullable();
            $table->string('pemegang_sebelum_nip', 30)->nullable();
            $table->string('pemegang_sebelum_nama', 150)->nullable();
            $table->string('pemegang_sesudah_nip', 30)->nullable();
            $table->string('pemegang_sesudah_nama', 150)->nullable();
            $table->string('lokasi_ruangan', 150)->nullable();
            $table->string('metode_pencatatan', 30)->default('manual'); // manual, qr_scan, sistem, import
            $table->string('foto_bukti')->nullable();
            $table->text('catatan')->nullable();
            $table->dateTime('tanggal_pencatatan');
            $table->string('dicatat_oleh', 100)->nullable();
            $table->timestamps();

            $table->index(['bmn_barang_id', 'tanggal_pencatatan'], 'idx_riwayat_barang_tanggal');
        });

        Schema::table('bmn_pengajuans', function (Blueprint $table) {
            if (! Schema::hasColumn('bmn_pengajuans', 'daftar_barang_ids')) {
                $table->json('daftar_barang_ids')->nullable()->after('bmn_barang_id');
            }
            if (! Schema::hasColumn('bmn_pengajuans', 'nomor_sk_penghapusan')) {
                $table->string('nomor_sk_penghapusan', 150)->nullable()->after('bast_file');
            }
            if (! Schema::hasColumn('bmn_pengajuans', 'tanggal_penghapusan')) {
                $table->date('tanggal_penghapusan')->nullable()->after('nomor_sk_penghapusan');
            }
            if (! Schema::hasColumn('bmn_pengajuans', 'pbj_paket_id')) {
                $table->unsignedBigInteger('pbj_paket_id')->nullable()->after('tanggal_penghapusan');
            }
            if (! Schema::hasColumn('bmn_pengajuans', 'nomor_kontrak')) {
                $table->string('nomor_kontrak', 150)->nullable()->after('pbj_paket_id');
            }
        });

        // Pastikan kolom jenis_pengajuan menerima nilai 'penghapusan' apabila sebelumnya bertipe ENUM
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE bmn_pengajuans MODIFY COLUMN jenis_pengajuan VARCHAR(50) NOT NULL");
        }
    }

    /**
     * Batalkan migrasi.
     */
    public function down(): void
    {
        Schema::dropIfExists('bmn_barang_riwayats');

        Schema::table('bmn_pengajuans', function (Blueprint $table) {
            $table->dropColumn([
                'daftar_barang_ids',
                'nomor_sk_penghapusan',
                'tanggal_penghapusan',
                'pbj_paket_id',
                'nomor_kontrak',
            ]);
        });

        Schema::table('bmn_barangs', function (Blueprint $table) {
            $table->dropIndex('idx_bmn_natural_key');
            $table->dropSoftDeletes();
            $table->dropColumn([
                'qr_token',
                'lokasi_ruangan',
                'tanggal_penghapusan',
                'nomor_sk_penghapusan',
            ]);
        });
    }
};