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
        Schema::create('perjadin_laporan_public_links', function (Blueprint $table) {
            $table->id();
            $table->char('surat_tugas_id', 36)->index();
            $table->string('token', 64)->unique();
            $table->string('pin_hash')->nullable();
            $table->dateTime('pin_set_at')->nullable();
            $table->dateTime('expires_at');
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();

            $table->foreign('surat_tugas_id')
                ->references('id')
                ->on('perjadin_surat_tugas')
                ->onDelete('cascade');

            $table->foreign('created_by')
                ->references('id')
                ->on('users')
                ->onDelete('set null');
        });

        if (Schema::hasColumn('perjadin_surat_tugas', 'public_token')) {
            Schema::table('perjadin_surat_tugas', function (Blueprint $table) {
                // $table->dropUnique(['public_token']);
                $table->dropColumn('public_token');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('perjadin_surat_tugas', 'public_token')) {
            Schema::table('perjadin_surat_tugas', function (Blueprint $table) {
                $table->string('public_token', 32)->nullable()->unique()->after('status');
            });
        }

        Schema::dropIfExists('perjadin_laporan_public_links');
    }
};
