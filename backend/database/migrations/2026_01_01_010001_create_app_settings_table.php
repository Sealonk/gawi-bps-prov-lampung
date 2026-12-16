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
        Schema::create('app_settings', function (Blueprint $table) {
            $table->id();
            $table->string('app_name', 50)->default('GAWI');
            $table->string('app_long_name')->default('Gerakan Administrasi Wujudkan Integrasi');
            $table->text('deskripsi')->nullable();
            $table->string('owner_satker_kode', 50)->nullable();
            $table->string('instansi_name')->nullable();
            $table->string('logo_url')->nullable();
            $table->string('favicon_url')->nullable();
            $table->string('github_link')->default('https://github.com/bps1800/gawi-app');
            $table->string('website_url')->nullable();
            $table->string('email_official', 100)->nullable();
            $table->string('telepon', 50)->nullable();
            $table->string('whatsapp', 50)->nullable();
            $table->text('alamat')->nullable();
            $table->string('version', 10)->default('1.0.0');
            $table->timestamps();

            $table->foreign('owner_satker_kode')->references('kode')->on('satuan_kerjas')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('app_settings');
    }
};
