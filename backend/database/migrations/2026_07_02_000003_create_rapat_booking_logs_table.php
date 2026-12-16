<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rapat_booking_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rapat_booking_id')
                ->constrained('rapat_bookings')
                ->cascadeOnDelete();
            $table->string('aksi', 100);
            $table->text('keterangan')->nullable();
            $table->string('actor_nip_baru', 50)->nullable();
            $table->string('actor_nama')->nullable();
            $table->timestamps();

            $table->foreign('actor_nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rapat_booking_logs');
    }
};
