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
        Schema::create('rapat_documents', function (Blueprint $table) {
            $table->id();

            $table->foreignId('rapat_booking_id')
                ->constrained('rapat_bookings')
                ->cascadeOnDelete();

            $table->enum('jenis_dokumen', [
                'undangan',
                'daftar_hadir',
                'dokumentasi',
                'notulensi',
            ]);

            $table->string('file_path');
            $table->string('uploaded_by');
            $table->string('nama_file')->nullable();

            $table->timestamps();

            $table->foreign('uploaded_by')->references('email')->on('users')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rapat_documents');
    }
};
