<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menambahkan kolom created_by pada tabel mitras dan stakeholders
     * agar role operator dapat mengedit/menghapus data yang dibuatnya sendiri.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('mitras', 'created_by')) {
            Schema::table('mitras', function (Blueprint $table) {
                $table->string('created_by', 150)->nullable()->after('status');
            });
        }

        if (! Schema::hasColumn('stakeholders', 'created_by')) {
            Schema::table('stakeholders', function (Blueprint $table) {
                $table->string('created_by', 150)->nullable()->after('status');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('mitras', 'created_by')) {
            Schema::table('mitras', function (Blueprint $table) {
                $table->dropColumn('created_by');
            });
        }

        if (Schema::hasColumn('stakeholders', 'created_by')) {
            Schema::table('stakeholders', function (Blueprint $table) {
                $table->dropColumn('created_by');
            });
        }
    }
};
