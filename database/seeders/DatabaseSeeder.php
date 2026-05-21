<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            // 1) Superadmin dulu
            SuperAdminSeeder::class,
            // AdminSeeder::class,

            // 2) Sample users lain
            ViewerSeeder::class,
            // InspectorSeeder::class,
            // SiteSeeder::class,
            // TreeSeeder::class,
            // TaskSeeder::class,
            // TaskCommentSeeder::class,
            // TreeLogSeeder::class,
            TreeDamageLocationSeeder::class,
            TreeDamageTypeSeeder::class,
            TreeSeverityClassSeeder::class,
            // TreeDamageSeeder::class,
        ]);
    }
}
