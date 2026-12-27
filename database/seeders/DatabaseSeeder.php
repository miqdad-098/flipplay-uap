<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'creator@flipplay.test'],
            [
                'name' => 'Creator FlipPlay',
                'password' => Hash::make('password123'),
                'role' => 'creator',
            ]
        );

        User::updateOrCreate(
            ['email' => 'user@flipplay.test'],
            [
                'name' => 'User Biasa',
                'password' => Hash::make('password123'),
                'role' => 'user',
            ]
        );
    }
}