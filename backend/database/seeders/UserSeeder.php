<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Ramsey\Uuid\Uuid;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $email = config('app.superadmin_email');
        $username = explode('@', $email)[0];
        $password = config('app.superadmin_pass');

        $superadmin = User::firstOrCreate(
            ['username' => $username],
            [
                'email' => $email,
                'slug' => Uuid::uuid7()->toString(),
                'password' => Hash::make($password),
                'status' => true,
            ]
        );

        // Assign default roles for Super Admin
        $roles = explode(',', config('app.superadmin_roles'));
        $superadmin->assignRole($roles);
    }
}
