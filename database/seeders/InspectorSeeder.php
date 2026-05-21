<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class InspectorSeeder extends Seeder
{
    public function run(): void
    {
        // Kalau sudah ada minimal 1 inspector, tidak usah seed lagi
        if (User::where('role', User::ROLE_INSPECTOR)->exists()) {
            $this->command?->info('InspectorSeeder: sudah ada inspector, lewati.');
            return;
        }

        $inspectors = [
            ['name' => 'Ibal',   'username' => 'ibal',   'email' => 'ibal@gmail.com'],
            ['name' => 'Riky',   'username' => 'riky',   'email' => 'riky@gmail.com'],
            ['name' => 'Rizki',  'username' => 'rizki',  'email' => 'rizki@gmail.com'],
            ['name' => 'David',  'username' => 'david',  'email' => 'david@gmail.com'],
            ['name' => 'Sigit',  'username' => 'sigit',  'email' => 'sigit@gmail.com'],
            ['name' => 'Nadya',  'username' => 'nadya',  'email' => 'nadya@gmail.com'],
            ['name' => 'Ahmad',  'username' => 'ahmad',  'email' => 'ahmad@gmail.com'],
            ['name' => 'Arya',   'username' => 'arya',   'email' => 'arya@gmail.com'],
            ['name' => 'Agus',   'username' => 'agus',   'email' => 'agus@gmail.com'],
            ['name' => 'Jourji', 'username' => 'jourji', 'email' => 'jourji@gmail.com'],
            ['name' => 'Nicho',  'username' => 'nicho',  'email' => 'nicho@gmail.com'],
        ];

        foreach ($inspectors as $i) {
            // jaga-jaga kalau ada username yang tidak boleh dipakai
            if (in_array($i['username'], ['admin', 'superadmin'], true)) {
                continue;
            }

            User::updateOrCreate(
                // pakai email sebagai key unik
                ['email' => $i['email']],
                [
                    'name'              => $i['name'],
                    'username'          => $i['username'],
                    'password'          => Hash::make($i['username']), // password = username
                    'role'              => User::ROLE_INSPECTOR,
                    'email_verified_at' => now(),
                ]
            );
        }

        $this->command?->info('InspectorSeeder: sample inspectors created/updated.');
    }
}
