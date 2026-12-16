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
        Schema::create('diskusi_votes', function (Blueprint $table) {
            $table->id();
            $table->string('user_email');
            $table->foreignId('discussion_id')->constrained('diskusis')->onDelete('cascade');
            $table->enum('vote_type', ['like', 'dislike']);
            $table->timestamps();

            $table->foreign('user_email')->references('email')->on('users')->onDelete('cascade');
            $table->unique(['user_email', 'discussion_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('diskusi_votes');
    }
};
