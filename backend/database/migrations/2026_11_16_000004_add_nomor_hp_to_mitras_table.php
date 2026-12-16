<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('mitras') && ! Schema::hasColumn('mitras', 'nomor_hp')) {
            Schema::table('mitras', function (Blueprint $table) {
                $table->string('nomor_hp', 25)->nullable()->after('nik_nip');
            });
        }

        // Seed roles keuangan jika belum ada
        $roles = [
            'keuangan-superadmin',
            'keuangan-admin',
            'keuangan-operator-notifikasi',
            'keuangan-supervisor',
        ];

        foreach ($roles as $roleName) {
            Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('mitras') && Schema::hasColumn('mitras', 'nomor_hp')) {
            Schema::table('mitras', function (Blueprint $table) {
                $table->dropColumn('nomor_hp');
            });
        }
    }
};
