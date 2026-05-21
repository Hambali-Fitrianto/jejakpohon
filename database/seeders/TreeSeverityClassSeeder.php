<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TreeSeverityClassSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('tree_severity_classes')->truncate();

        DB::table('tree_severity_classes')->insert([
            // Kode → bobot z:
            // 0 → 1.0
            // 1 → 1.1
            // 2 → 1.2
            // 3 → 1.3
            // 4 → 1.4
            // 5 → 1.5
            // 6 → 1.6
            // 7 → 1.7
            // 8 → 1.8
            // 9 → 1.9

            [
                'code'        => 0,
                'weight_z'    => 1.0,
                'min_percent' => 1,
                'max_percent' => 9,   // 01–09
            ],
            [
                'code'        => 1,
                'weight_z'    => 1.1,
                'min_percent' => 10,
                'max_percent' => 19,  // 10–19
            ],
            [
                'code'        => 2,
                'weight_z'    => 1.2,
                'min_percent' => 20,
                'max_percent' => 29,  // 20–29
            ],
            [
                'code'        => 3,
                'weight_z'    => 1.3,
                'min_percent' => 30,
                'max_percent' => 39,  // 30–39
            ],
            [
                'code'        => 4,
                'weight_z'    => 1.4,
                'min_percent' => 40,
                'max_percent' => 49,  // 40–49
            ],
            [
                'code'        => 5,
                'weight_z'    => 1.5,
                'min_percent' => 50,
                'max_percent' => 59,  // 50–59
            ],
            [
                'code'        => 6,
                'weight_z'    => 1.6,
                'min_percent' => 60,
                'max_percent' => 69,  // 60–69
            ],
            [
                'code'        => 7,
                'weight_z'    => 1.7,
                'min_percent' => 70,
                'max_percent' => 79,  // 70–79
            ],
            [
                'code'        => 8,
                'weight_z'    => 1.8,
                'min_percent' => 80,
                'max_percent' => 89,  // 80–89
            ],
            [
                'code'        => 9,
                'weight_z'    => 1.9,
                'min_percent' => 90,
                'max_percent' => 99,  // 90–99
            ],
        ]);
    }
}
