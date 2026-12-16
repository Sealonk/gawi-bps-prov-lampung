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
        Schema::create('satuan_kerjas', function (Blueprint $table) {
            $table->id();
            $table->char('slug', 36)->unique();
            $table->string('kode', 4)->unique();
            $table->string('nama');
            $table->string('kepala_nip_baru', 50)->nullable();
            $table->string('ibukota', 100)->nullable();
            $table->text('alamat')->nullable();
            $table->string('kode_pos', 10)->nullable();
            $table->string('telepon', 20)->nullable();
            $table->string('email')->nullable();
            $table->string('website')->nullable();
            $table->boolean('status')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        Schema::dropIfExists('satuan_kerjas');
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
};
