<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rapat_bookings', function (Blueprint $table) {
            $table->id();

            $table->string('satuan_kerja_kode', 50)->nullable();

            $table->char('slug', 36)->unique();

            $table->enum('jenis_rapat', ['online', 'offline', 'hybrid']);

            $table->string('nama_kegiatan', 200);

            $table->date('tanggal');
            $table->date('tanggal_selesai')->nullable();
            $table->time('waktu_mulai');
            $table->time('waktu_selesai');

            $table->foreignId('rapat_room_id')->nullable()->constrained('rapat_rooms')->nullOnDelete();
            $table->foreignId('zoom_account_id')->nullable()->constrained('zoom_accounts')->nullOnDelete();
            $table->string('zoom_link')->nullable();

            $table->string('penanggung_jawab_nip_baru', 50)->nullable();
            $table->string('pemimpin_rapat_nip_baru', 50)->nullable();
            $table->string('notulis_nip_baru', 50)->nullable();
            $table->string('pembuat_booking_nip_baru', 50)->nullable();

            $table->integer('jumlah_peserta')->nullable();

            $table->boolean('snack_corner')->default(false);
            $table->boolean('snack_box')->default(false);
            $table->boolean('kopi_teh')->default(false);
            $table->integer('jumlah_konsumsi')->nullable();

            $table->text('catatan')->nullable();
            $table->text('notulen_content')->nullable();

            $table->enum('status', [
                'draf',
                'menunggu_approval',
                'disetujui',
                'ditolak',
                'dokumentasi',
                'tindak_lanjut',
                'selesai'
            ])->default('draf');

            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->cascadeOnDelete();
            $table->foreign('penanggung_jawab_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
            $table->foreign('pemimpin_rapat_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
            $table->foreign('notulis_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
            $table->foreign('pembuat_booking_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rapat_bookings');
    }
};
