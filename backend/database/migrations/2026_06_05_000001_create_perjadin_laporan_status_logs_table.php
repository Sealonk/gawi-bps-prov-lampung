<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perjadin_laporan_status_logs', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->char('laporan_id', 36);
            $table->enum('status', ['create', 'submit', 'approve', 'reject', 'finish']);
            $table->string('eksekutor_nip_baru', 50)->nullable();
            $table->text('catatan')->nullable();
            $table->timestamps();

            $table->index(['laporan_id', 'status']);
            $table->index('eksekutor_nip_baru');

            $table->foreign('laporan_id')
                ->references('id')
                ->on('perjadin_laporans')
                ->onDelete('cascade');

            $table->foreign('eksekutor_nip_baru')
                ->references('nip_baru')
                ->on('pegawais')
                ->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::disableForeignKeyConstraints();
        Schema::dropIfExists('perjadin_laporan_status_logs');
        Schema::enableForeignKeyConstraints();
    }
};

