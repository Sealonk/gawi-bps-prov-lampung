<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RolePermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Seed Roles from CSV
        $this->seedRoles();

        // 2. Seed Permissions from CSV
        $this->seedPermissions();
    }

    private function seedRoles(): void
    {
        $csvPath = database_path('data/roles.csv');

        if (! file_exists($csvPath)) {
            $this->command->warn("File not found: $csvPath");

            return;
        }

        $file = fopen($csvPath, 'r');
        $header = fgetcsv($file); // Skip header

        while (($row = fgetcsv($file)) !== false) {
            $name = $row[0];
            $guardName = $row[1] ?? 'web';

            $role = Role::firstOrCreate(
                ['name' => $name, 'guard_name' => $guardName]
            );
        }

        fclose($file);
        $this->command->info('Roles seeded successfully.');
    }

    private function seedPermissions(): void
    {
        $csvPath = database_path('data/permissions.csv');

        if (! file_exists($csvPath)) {
            $this->command->warn("File not found: $csvPath");

            return;
        }

        $file = fopen($csvPath, 'r');
        $header = fgetcsv($file); // Skip header

        while (($row = fgetcsv($file)) !== false) {
            $name = $row[0];
            $guardName = $row[1] ?? 'web';

            Permission::firstOrCreate(
                ['name' => $name, 'guard_name' => $guardName]
            );
        }

        fclose($file);
        $this->command->info('Permissions seeded successfully.');
    }
}
