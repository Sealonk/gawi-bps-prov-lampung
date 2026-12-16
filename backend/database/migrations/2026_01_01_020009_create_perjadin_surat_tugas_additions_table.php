<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perjadin_surat_tugas_additions', function (Blueprint $table) {
            $table->id();
            $table->char('surat_tugas_id', 36);
            $table->text('menimbang')->nullable();
            $table->text('mengingat')->nullable();
            $table->timestamps();

            $table->foreign('surat_tugas_id')->references('id')->on('perjadin_surat_tugas')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('perjadin_surat_tugas_additions');
    }
};
