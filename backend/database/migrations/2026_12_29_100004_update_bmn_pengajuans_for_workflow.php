<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const FOREIGN = [
        'rekanan_id', 'target_ruangan_id', 'dibuat_oleh_id',
        'foto_barang_berkas_id', 'foto_nup_berkas_id', 'nota_berkas_id', 'lampiran_berkas_id',
    ];

    private const KOLOM = [
        'posisi', 'hasil', 'kondisi_awal', 'eksekutor', 'rekomendasi_tim_ti', 'rekomendasi_ti_oleh', 'rekomendasi_ti_nip',
        'rekomendasi_ti_pada', 'target_pemegang_nama', 'target_pemegang_nip', 'disetujui_nip', 'bast_nomor', 'bast_tanggal',
        'diajukan_pada', 'selesai_pada',
    ];

    /**
     * Posisi tiket, rekomendasi Tim TI, rekanan, BAST, dan berkas pendukung pengajuan.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('bmn_pengajuans', 'posisi')) {
            Schema::table('bmn_pengajuans', function (Blueprint $table) {
                $table->string('posisi', 30)->default('draft')->after('status')->index();
                $table->string('hasil', 50)->nullable()->after('posisi');
                $table->string('kondisi_awal', 50)->nullable()->after('hasil');
                $table->string('eksekutor', 150)->nullable()->after('kondisi_awal');
                $table->foreignId('rekanan_id')->nullable()->after('eksekutor')->constrained('bmn_rekanans')->nullOnDelete();

                $table->text('rekomendasi_tim_ti')->nullable()->after('rekanan_id');
                $table->string('rekomendasi_ti_oleh', 150)->nullable()->after('rekomendasi_tim_ti');
                $table->string('rekomendasi_ti_nip', 50)->nullable()->after('rekomendasi_ti_oleh');
                $table->dateTime('rekomendasi_ti_pada')->nullable()->after('rekomendasi_ti_nip');

                $table->string('target_pemegang_nama', 150)->nullable()->after('rekomendasi_ti_pada');
                $table->string('target_pemegang_nip', 50)->nullable()->after('target_pemegang_nama');
                $table->foreignId('target_ruangan_id')->nullable()->after('target_pemegang_nip')
                    ->constrained('bmn_ruangans')->nullOnDelete();

                $table->string('disetujui_nip', 50)->nullable()->after('disetujui_oleh'); // dicetak pada BAST
                $table->string('bast_nomor', 150)->nullable()->after('bast_file')->index();
                $table->date('bast_tanggal')->nullable()->after('bast_nomor');

                foreach (['foto_barang_berkas_id', 'foto_nup_berkas_id', 'nota_berkas_id', 'lampiran_berkas_id'] as $kolom) {
                    $table->foreignUuid($kolom)->nullable()->constrained('bmn_berkas')->nullOnDelete();
                }

                $table->foreignId('dibuat_oleh_id')->nullable()->constrained('users')->nullOnDelete();
                $table->dateTime('diajukan_pada')->nullable()->index();
                $table->dateTime('selesai_pada')->nullable();
            });

            $this->isiPosisiDataLama();
        }

        Schema::table('bmn_barang_riwayats', function (Blueprint $table) {
            // Kejadian seperti pindah lokasi tidak mengubah kondisi
            $table->string('kondisi_sesudah', 50)->nullable()->change();
            $table->string('kondisi_sebelum', 50)->nullable()->change();
            if (! Schema::hasColumn('bmn_barang_riwayats', 'lampiran')) {
                $table->json('lampiran')->nullable()->after('foto_bukti');
            }
        });
    }

    /** Pengajuan yang dibuat sebelum ada kolom posisi mendapat posisi sesuai statusnya. */
    private function isiPosisiDataLama(): void
    {
        DB::table('bmn_pengajuans')->update([
            'posisi' => DB::raw("CASE
                WHEN status = 'draf' THEN 'draft'
                WHEN status = 'menunggu_persetujuan' THEN 'admin_bmn'
                WHEN status = 'disetujui' AND jenis_pengajuan = 'peminjaman' THEN 'dipinjam'
                WHEN status = 'disetujui' AND jenis_pengajuan = 'pemeliharaan' THEN 'admin_bmn'
                ELSE 'selesai' END"),
            'diajukan_pada' => DB::raw("CASE WHEN status = 'draf' THEN NULL ELSE created_at END"),
            'selesai_pada' => DB::raw("CASE WHEN status IN ('selesai', 'ditolak') THEN updated_at ELSE NULL END"),
        ]);
    }

    /** Aman diulang: MariaDB tidak membatalkan perubahan struktur bila rollback berhenti di tengah. */
    public function down(): void
    {
        DB::table('bmn_barang_riwayats')->whereNull('kondisi_sesudah')->update(['kondisi_sesudah' => '']);
        Schema::table('bmn_barang_riwayats', function (Blueprint $table) {
            if (Schema::hasColumn('bmn_barang_riwayats', 'lampiran')) {
                $table->dropColumn('lampiran');
            }
            $table->string('kondisi_sesudah', 30)->nullable(false)->change();
            $table->string('kondisi_sebelum', 30)->nullable()->change();
        });

        $berelasi = collect(Schema::getForeignKeys('bmn_pengajuans'))->pluck('columns')->flatten()->intersect(self::FOREIGN);
        $kolom = array_intersect([...self::FOREIGN, ...self::KOLOM], Schema::getColumnListing('bmn_pengajuans'));

        Schema::table('bmn_pengajuans', function (Blueprint $table) use ($berelasi) {
            $berelasi->each(fn (string $nama) => $table->dropForeign([$nama]));
        });
        if ($kolom) {
            Schema::table('bmn_pengajuans', fn (Blueprint $table) => $table->dropColumn(array_values($kolom)));
        }
    }
};
