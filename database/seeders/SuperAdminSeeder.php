<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        // Kalau sebelumnya pernah ke-soft-delete, kita restore
        $user = User::withTrashed()
            ->where('email', 'superadmin@gmail.com')
            ->first();

        if ($user) {
            $user->restore();
            $user->forceFill([
                'name'     => 'Superadmin Jejak Pohon',
                'username' => 'sa_jejakpohon',
                'password' => Hash::make('sa_jejakpohon'),
                'role'     => User::ROLE_SUPERADMIN,
            ])->save();
        } else {
            $user = User::create([
                'name'     => 'Superadmin Jejak Pohon',
                'username' => 'sa_jejakpohon',
                'email'    => 'superadmin@gmail.com',
                'password' => Hash::make('sa_jejakpohon'),
                'role'     => User::ROLE_SUPERADMIN,
            ]);
        }

        $this->command?->info(
            "Superadmin Jejak Pohon created/updated: {$user->email} / jejakpohon"
        );
    }
}
