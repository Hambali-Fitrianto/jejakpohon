<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Site;

class SiteSeeder extends Seeder
{
    public function run(): void
    {
        $names = [
            'Kawasan Utara',
            'Kawasan Timur',
            'Kawasan Barat',
            'Kawasan Selatan',
            'Kawasan Puncak',
        ];

        foreach ($names as $i => $name) {
            Site::updateOrCreate(
                ['name' => $name],
                ['code' => 'S-'.str_pad((string)($i+1), 3, '0', STR_PAD_LEFT)]
            );
        }
    }
}
