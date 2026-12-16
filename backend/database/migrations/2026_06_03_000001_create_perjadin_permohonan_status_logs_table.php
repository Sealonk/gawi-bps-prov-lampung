<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perjadin_permohonan_status_logs', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->char('permohonan_id', 36);
            $table->enum('status', ['create', 'submit', 'approve', 'reject', 'generate', 'finish']);
            $table->string('eksekutor_nip_baru', 50)->nullable();
            $table->text('catatan')->nullable();
            $table->timestamps();

            $table->index(['permohonan_id', 'status']);
            $table->index('eksekutor_nip_baru');

            $table->foreign('permohonan_id')
                ->references('id')
                ->on('perjadin_permohonans')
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
        Schema::dropIfExists('perjadin_permohonan_status_logs');
        Schema::enableForeignKeyConstraints();
    }
};

