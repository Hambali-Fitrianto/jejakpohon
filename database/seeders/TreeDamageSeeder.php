<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TreeDamageSeeder extends Seeder
{
    public function run(): void
    {
        /*
         * Biar bersih: kosongkan dulu semua master kerusakan.
         * Jangan lupa: kalau ada foreign key ke tabel ini dan error,
         * jalankan dulu:
         *   php artisan migrate:fresh --seed
         * (fresh akan drop semua tabel, jadi aman).
         */
        DB::table('tree_damage_locations')->truncate();
        DB::table('tree_damage_types')->truncate();
        DB::table('tree_severity_classes')->truncate();

        // ==========================
        // Tabel 1 – Lokasi Kerusakan (X)
        // ==========================
        // Pembobotan x:
        // 0 => 0.0
        // 1 => 2.0
        // 2 => 2.0
        // 3 => 1.8
        // 4 => 1.8
        // 5 => 1.6
        // 6 => 1.2
        // 7 => 1.0
        // 8 => 1.0
        // 9 => 1.0
        DB::table('tree_damage_locations')->insert([
            [
                'code'     => 0,
                'name'     => 'Tidak ada kerusakan',
                'weight_x' => 0.0,
            ],
            [
                'code'     => 1,
                'name'     => 'Akar dan tunggak muncul (30 cm tingginya titik ukur di atas tanah)',
                'weight_x' => 2.0,
            ],
            [
                'code'     => 2,
                'name'     => 'Batang bagian bawah dan akar',
                'weight_x' => 2.0,
            ],
            [
                'code'     => 3,
                'name'     => 'Batang bagian bawah (setengah bagian bawah dari batang antara tunggak dan dasar tajuk hidup)',
                'weight_x' => 1.8,
            ],
            [
                'code'     => 4,
                'name'     => 'Bagian bawah dan bagian atas batang',
                'weight_x' => 1.8,
            ],
            [
                'code'     => 5,
                'name'     => 'Bagian atas batang (setengah bagian atas dari batang antara tunggak dan dasar tajuk hidup)',
                'weight_x' => 1.6,
            ],
            [
                'code'     => 6,
                'name'     => 'Batang tajuk (batang utama di dalam daerah tajuk hidup, di atas dasar tajuk hidup)',
                'weight_x' => 1.2,
            ],
            [
                'code'     => 7,
                'name'     => 'Cabang (lebih besar 2.45 cm pada titik percabangan terhadap batang utama atau batang tajuk di dalam daerah tajuk hidup)',
                'weight_x' => 1.0,
            ],
            [
                'code'     => 8,
                'name'     => 'Tunas dan pucuk',
                'weight_x' => 1.0,
            ],
            [
                'code'     => 9,
                'name'     => 'Daun',
                'weight_x' => 1.0,
            ],
        ]);

        // =======================
        // Tabel 2 – Tipe Kerusakan (Y)
        // =======================
        // Pembobotan y:
        // 01,26 => 1.9
        // 02    => 1.7
        // 03,04 => 1.5
        // 05    => 2.0
        // 06    => 1.5
        // 11    => 2.0
        // 12    => 1.6
        // 13,20 => 1.5
        // 21    => 1.3
        // 22,23,24,25,31 => 1.0
        DB::table('tree_damage_types')->insert([
            ['code' => '01', 'name' => 'Kanker',                                              'weight_y' => 1.9],
            ['code' => '02', 'name' => 'Tubuh buah, konk, dan indikator lain tentang lapuk',  'weight_y' => 1.7],
            ['code' => '03', 'name' => 'Luka terbuka',                                        'weight_y' => 1.5],
            ['code' => '04', 'name' => 'Gummosis / resinosis',                                'weight_y' => 1.5],
            ['code' => '05', 'name' => 'Batang pecah',                                        'weight_y' => 2.0],
            ['code' => '06', 'name' => 'Sarang rayap',                                        'weight_y' => 1.5],
            ['code' => '11', 'name' => 'Batang/akar patah < 3 kaki dari batang',             'weight_y' => 2.0],
            ['code' => '12', 'name' => 'Burl pada batang/akar',                               'weight_y' => 1.6],
            ['code' => '13', 'name' => 'Akar patah/mati < 3 kaki dari batang',               'weight_y' => 1.5],
            ['code' => '20', 'name' => 'Liana',                                               'weight_y' => 1.5],
            ['code' => '21', 'name' => 'Mati pucuk dan hilangnya pucuk dominan',             'weight_y' => 1.3],
            ['code' => '22', 'name' => 'Cabang mati atau patah',                              'weight_y' => 1.0],
            ['code' => '23', 'name' => 'Burl/percabangan yang berlebihan',                   'weight_y' => 1.0],
            ['code' => '24', 'name' => 'Pucuk, daun atau tunas rusak',                        'weight_y' => 1.0],
            ['code' => '25', 'name' => 'Daun berubah warna',                                  'weight_y' => 1.0],
            ['code' => '26', 'name' => 'Karat puru',                                          'weight_y' => 1.9],
            ['code' => '31', 'name' => 'Lain-lain (untuk yang tidak disebutkan di atas)',     'weight_y' => 1.0],
        ]);

        // ============================
        // Tabel 3 – Kelas Keparahan (Z)
        // ============================
        // Pembobotan z:
        // 0 => 1.0
        // 1 => 1.1
        // 2 => 1.2
        // 3 => 1.3
        // 4 => 1.4
        // 5 => 1.5
        // 6 => 1.6
        // 7 => 1.7
        // 8 => 1.8
        // 9 => 1.9
        DB::table('tree_severity_classes')->insert([
            ['code' => 0, 'min_percent' =>  1, 'max_percent' =>  9, 'weight_z' => 1.0], // 01–09
            ['code' => 1, 'min_percent' => 10, 'max_percent' => 19, 'weight_z' => 1.1], // 10–19
            ['code' => 2, 'min_percent' => 20, 'max_percent' => 29, 'weight_z' => 1.2], // 20–29
            ['code' => 3, 'min_percent' => 30, 'max_percent' => 39, 'weight_z' => 1.3], // 30–39
            ['code' => 4, 'min_percent' => 40, 'max_percent' => 49, 'weight_z' => 1.4], // 40–49
            ['code' => 5, 'min_percent' => 50, 'max_percent' => 59, 'weight_z' => 1.5], // 50–59
            ['code' => 6, 'min_percent' => 60, 'max_percent' => 69, 'weight_z' => 1.6], // 60–69
            ['code' => 7, 'min_percent' => 70, 'max_percent' => 79, 'weight_z' => 1.7], // 70–79
            ['code' => 8, 'min_percent' => 80, 'max_percent' => 89, 'weight_z' => 1.8], // 80–89
            ['code' => 9, 'min_percent' => 90, 'max_percent' => 99, 'weight_z' => 1.9], // 90–99
        ]);
    }
}
