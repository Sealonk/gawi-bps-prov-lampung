<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('rapat_booking_rooms')) {
            Schema::create('rapat_booking_rooms', function (Blueprint $table) {
                $table->id();
                $table->foreignId('rapat_booking_id')
                    ->constrained('rapat_bookings')
                    ->cascadeOnDelete();
                $table->foreignId('rapat_room_id')
                    ->constrained('rapat_rooms')
                    ->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['rapat_booking_id', 'rapat_room_id']);
            });
        }

        // Backfill data lama dari rapat_bookings.rapat_room_id ke tabel pivot
        if (Schema::hasTable('rapat_bookings') && Schema::hasTable('rapat_booking_rooms')) {
            $now = now();
            $existing = DB::table('rapat_bookings')
                ->whereNotNull('rapat_room_id')
                ->select(['id', 'rapat_room_id'])
                ->get();

            $rows = [];
            foreach ($existing as $row) {
                $rows[] = [
                    'rapat_booking_id' => $row->id,
                    'rapat_room_id' => $row->rapat_room_id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach (array_chunk($rows, 200) as $chunk) {
                DB::table('rapat_booking_rooms')->insertOrIgnore($chunk);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('rapat_booking_rooms');
    }
};
