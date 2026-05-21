<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TreeDamageLocationSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('tree_damage_locations')->truncate();

        DB::table('tree_damage_locations')->insert([
            // Kode & bobot diambil dari tabel:
            // 0 → 0.0
            // 1 → 2.0
            // 2 → 2.0
            // 3 → 1.8
            // 4 → 1.8
            // 5 → 1.6
            // 6 → 1.2
            // 7 → 1.0
            // 8 → 1.0
            // 9 → 1.0

            [
                'code'      => 0,
                'weight_x'  => 0.0,
                'name'      => 'Tidak ada kerusakan',
            ],
            [
                'code'      => 1,
                'weight_x'  => 2.0,
                'name'      => 'Akar dan tunggak muncul (30 cm tingginya titik ukur di atas tanah)',
            ],
            [
                'code'      => 2,
                'weight_x'  => 2.0,
                'name'      => 'Batang bagian bawah dan akar',
            ],
            [
                'code'      => 3,
                'weight_x'  => 1.8,
                'name'      => 'Batang bagian bawah (setengah bagian bawah dari batang antara tunggak dan dasar tajuk hidup)',
            ],
            [
                'code'      => 4,
                'weight_x'  => 1.8,
                'name'      => 'Bagian bawah dan bagian atas batang',
            ],
            [
                'code'      => 5,
                'weight_x'  => 1.6,
                'name'      => 'Bagian atas batang (setengah bagian atas dari batang antara tunggak dan dasar tajuk hidup)',
            ],
            [
                'code'      => 6,
                'weight_x'  => 1.2,
                'name'      => 'Batang tajuk (batang utama di dalam daerah tajuk hidup, di atas dasar tajuk hidup)',
            ],
            [
                'code'      => 7,
                'weight_x'  => 1.0,
                'name'      => 'Cabang (lebih besar 2.45 cm pada titik percabangan terhadap batang utama atau batang tajuk di dalam daerah tajuk hidup)',
            ],
            [
                'code'      => 8,
                'weight_x'  => 1.0,
                'name'      => 'Tunas dan pucuk',
            ],
            [
                'code'      => 9,
                'weight_x'  => 1.0,
                'name'      => 'Daun',
            ],
        ]);
    }
}
