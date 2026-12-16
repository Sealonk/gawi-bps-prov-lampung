<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('rapat_booking_pesertas')) {
            return;
        }

        Schema::create('rapat_booking_pesertas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rapat_booking_id')
                ->constrained('rapat_bookings')
                ->cascadeOnDelete();
            $table->enum('kategori', ['bps', 'non_bps']);
            $table->string('nip_baru', 50)->nullable();
            $table->string('nama')->nullable();
            $table->string('jabatan')->nullable();
            $table->string('satker')->nullable();
            $table->timestamps();

            $table->foreign('nip_baru')->references('nip_baru')->on('pegawais')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rapat_booking_pesertas');
    }
};
