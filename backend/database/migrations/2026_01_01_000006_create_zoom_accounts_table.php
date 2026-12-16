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
        Schema::create('zoom_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('satuan_kerja_kode', 50)->nullable();
            $table->char('slug', 36)->unique();
            $table->string('nama_akun', 100);
            $table->string('email_akun', 100)->nullable();
            $table->text('deskripsi')->nullable();
            $table->integer('kapasitas')->default(100);
            $table->integer('jumlah_lisensi')->default(100);
            $table->boolean('status')->default(true);
            $table->timestamps();

            $table->foreign('satuan_kerja_kode')->references('kode')->on('satuan_kerjas')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        Schema::dropIfExists('zoom_accounts');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
