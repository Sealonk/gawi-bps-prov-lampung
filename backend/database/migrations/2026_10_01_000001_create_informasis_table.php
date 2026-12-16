<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('informasis', function (Blueprint $table) {
            $table->id();
            $table->string('judul', 255);
            $table->string('kategori', 100)->nullable();
            $table->longText('isi_berita');
            $table->json('cloud_tags')->nullable();
            $table->string('pembuat_berita', 255)->nullable();
            $table->boolean('is_tampil')->default(false);
            $table->string('status', 50)->default('draft'); // draft, pending, approved, published, rejected, archived
            $table->dateTime('tampil_dari')->nullable();
            $table->dateTime('tampil_sampai')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('approved_by')->nullable();
            $table->dateTime('approved_at')->nullable();
            $table->text('rejected_reason')->nullable();
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('approved_by')->references('id')->on('users')->onDelete('set null');
            $table->index(['status', 'is_tampil']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('informasis');
    }
};
