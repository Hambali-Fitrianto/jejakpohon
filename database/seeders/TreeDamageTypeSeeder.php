<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TreeDamageTypeSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('tree_damage_types')->truncate();

        DB::table('tree_damage_types')->insert([
            // Kode → bobot (y) dari tabel yang kamu kirim:
            // 01,26 → 1.9
            // 02    → 1.7
            // 03,04 → 1.5
            // 05    → 2.0
            // 06    → 1.5
            // 11    → 2.0
            // 12    → 1.6
            // 13,20 → 1.5
            // 21    → 1.3
            // 22,23,24,25,31 → 1.0

            [
                'code'      => '01',
                'weight_y'  => 1.9,
                'name'      => 'Kanker',
            ],
            [
                'code'      => '02',
                'weight_y'  => 1.7,
                'name'      => 'Tubuh buah, konk, dan indikator lain tentang lapuk',
            ],
            [
                'code'      => '03',
                'weight_y'  => 1.5,
                'name'      => 'Luka terbuka',
            ],
            [
                'code'      => '04',
                'weight_y'  => 1.5,
                'name'      => 'Gummosis / resinosis',
            ],
            [
                'code'      => '05',
                'weight_y'  => 2.0,
                'name'      => 'Batang pecah',
            ],
            [
                'code'      => '06',
                'weight_y'  => 1.5,
                'name'      => 'Sarang rayap',
            ],
            [
                'code'      => '11',
                'weight_y'  => 2.0,
                'name'      => 'Batang/akar patah < 3 kaki dari batang',
            ],
            [
                'code'      => '12',
                'weight_y'  => 1.6,
                'name'      => 'Burl pada batang/akar',
            ],
            [
                'code'      => '13',
                'weight_y'  => 1.5,
                'name'      => 'Akar patah/mati < 3 kaki dari batang',
            ],
            [
                'code'      => '20',
                'weight_y'  => 1.5,
                'name'      => 'Liana',
            ],
            [
                'code'      => '21',
                'weight_y'  => 1.3,
                'name'      => 'Mati pucuk dan hilangnya pucuk dominan',
            ],
            [
                'code'      => '22',
                'weight_y'  => 1.0,
                'name'      => 'Cabang mati atau patah',
            ],
            [
                'code'      => '23',
                'weight_y'  => 1.0,
                'name'      => 'Burl/percabangan yang berlebihan',
            ],
            [
                'code'      => '24',
                'weight_y'  => 1.0,
                'name'      => 'Pucuk, daun atau tunas rusak',
            ],
            [
                'code'      => '25',
                'weight_y'  => 1.0,
                'name'      => 'Daun berubah warna',
            ],
            [
                'code'      => '26',
                'weight_y'  => 1.9,
                'name'      => 'Karat puru',
            ],
            [
                'code'      => '31',
                'weight_y'  => 1.0,
                'name'      => 'Lain-lain (untuk yang tidak disebutkan di atas)',
            ],
        ]);
    }
}
