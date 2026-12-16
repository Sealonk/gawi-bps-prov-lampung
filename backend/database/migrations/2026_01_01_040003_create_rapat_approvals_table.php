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
        Schema::create('rapat_approvals', function (Blueprint $table) {
            $table->id();

            $table->foreignId('rapat_booking_id')
                ->constrained('rapat_bookings')
                ->cascadeOnDelete();

            $table->enum('jenis_approval', ['ti', 'umum']);

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->enum('status', ['submit', 'approve', 'reject', 'finish'])->default('submit');

            $table->timestamp('approved_at')->nullable();

            $table->text('catatan')->nullable();

            $table->timestamps();

            $table->unique(['rapat_booking_id', 'jenis_approval']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rapat_approvals');
    }
};
