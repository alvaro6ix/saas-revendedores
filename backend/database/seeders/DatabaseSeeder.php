<?php

namespace Database\Seeders;

use App\Models\Tenant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Crear Usuario Admin
        Tenant::create([
            'name' => 'Admin Code69',
            'email' => 'admin@code69.com',
            'password' => Hash::make('password123'),
            'subscription_expires_at' => now()->addYear(),
            'is_active' => true,
            'is_super_admin' => true,
        ]);
    }
}