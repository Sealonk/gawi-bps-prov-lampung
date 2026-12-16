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
        Schema::create('pegawais', function (Blueprint $table) {
            $table->id();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->string('tim_kerja_kode', 50)->nullable();
            $table->char('slug', 36)->unique();
            $table->string('nama');
            $table->text('nama_gelar')->nullable();
            $table->enum('jenis_kelamin', ['L', 'P']);
            $table->string('nomor_hp', 20)->nullable();
            $table->string('nip_baru', 50)->nullable();
            $table->string('nip_lama', 50)->nullable();
            $table->string('email_bps');
            $table->string('email_personal')->nullable();
            $table->string('jabatan')->nullable();
            $table->string('golongan', 50)->nullable();
            $table->string('pangkat', 100)->nullable();
            $table->boolean('status')->default(true);
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->cascadeOnDelete();
            $table->foreign('tim_kerja_kode')->references('kode')->on('tim_kerjas')->nullOnDelete();
            $table->index('nip_baru');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        Schema::dropIfExists('pegawais');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
