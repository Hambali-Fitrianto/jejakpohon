<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Tree;
use App\Models\Site;

class TreeSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            [
                'local'  => 'Jati',
                'sci'    => 'Tectona grandis',
                'family' => 'Lamiaceae',
                'genus'  => 'Tectona',
                'site'   => 'Kawasan Utara',
            ],
            [
                'local'  => 'Mahoni',
                'sci'    => 'Swietenia macrophylla',
                'family' => 'Meliaceae',
                'genus'  => 'Swietenia',
                'site'   => 'Kawasan Utara',
            ],
            [
                'local'  => 'Cemara',
                'sci'    => 'Casuarina equisetifolia',
                'family' => 'Casuarinaceae',
                'genus'  => 'Casuarina',
                'site'   => 'Kawasan Timur',
            ],
            [
                'local'  => 'Pinus',
                'sci'    => 'Pinus merkusii',
                'family' => 'Pinaceae',
                'genus'  => 'Pinus',
                'site'   => 'Kawasan Timur',
            ],
            [
                'local'  => 'Akasia',
                'sci'    => 'Acacia mangium',
                'family' => 'Fabaceae',
                'genus'  => 'Acacia',
                'site'   => 'Kawasan Barat',
            ],
            [
                'local'  => 'Trembesi',
                'sci'    => 'Samanea saman',
                'family' => 'Fabaceae',
                'genus'  => 'Samanea',
                'site'   => 'Kawasan Barat',
            ],
            [
                'local'  => 'Sengon',
                'sci'    => 'Falcataria moluccana',
                'family' => 'Fabaceae',
                'genus'  => 'Falcataria',
                'site'   => 'Kawasan Selatan',
            ],
            [
                'local'  => 'Beringin',
                'sci'    => 'Ficus benjamina',
                'family' => 'Moraceae',
                'genus'  => 'Ficus',
                'site'   => 'Kawasan Selatan',
            ],
            [
                'local'  => 'Damar',
                'sci'    => 'Agathis dammara',
                'family' => 'Araucariaceae',
                'genus'  => 'Agathis',
                'site'   => 'Kawasan Puncak',
            ],
            [
                'local'  => 'Rasamala',
                'sci'    => 'Altingia excelsa',
                'family' => 'Altingiaceae',
                'genus'  => 'Altingia',
                'site'   => 'Kawasan Puncak',
            ],
            [
                'local'  => 'Karet',
                'sci'    => 'Hevea brasiliensis',
                'family' => 'Euphorbiaceae',
                'genus'  => 'Hevea',
                'site'   => 'Kawasan Barat',
            ],
            [
                'local'  => 'Suren',
                'sci'    => 'Toona sureni',
                'family' => 'Meliaceae',
                'genus'  => 'Toona',
                'site'   => 'Kawasan Utara',
            ],
        ];

        // nilai default sederhana untuk faktor kayu/biomassa per jenis lokal
        $biomassDefaults = [
            'Jati'     => ['bj' => 0.65, 'bef' => 1.30, 'f' => 0.70],
            'Mahoni'   => ['bj' => 0.60, 'bef' => 1.25, 'f' => 0.70],
            'Cemara'   => ['bj' => 0.45, 'bef' => 1.40, 'f' => 0.75],
            'Pinus'    => ['bj' => 0.50, 'bef' => 1.35, 'f' => 0.75],
            'Akasia'   => ['bj' => 0.55, 'bef' => 1.30, 'f' => 0.70],
            'Trembesi' => ['bj' => 0.60, 'bef' => 1.20, 'f' => 0.65],
            'Sengon'   => ['bj' => 0.35, 'bef' => 1.60, 'f' => 0.80],
            'Beringin' => ['bj' => 0.55, 'bef' => 1.25, 'f' => 0.70],
            'Damar'    => ['bj' => 0.50, 'bef' => 1.30, 'f' => 0.70],
            'Rasamala' => ['bj' => 0.60, 'bef' => 1.25, 'f' => 0.70],
            'Karet'    => ['bj' => 0.55, 'bef' => 1.30, 'f' => 0.70],
            'Suren'    => ['bj' => 0.55, 'bef' => 1.30, 'f' => 0.70],
        ];

        // cari nomor terakhir dari code P-00001
        $start = (int) Tree::query()
            ->selectRaw("COALESCE(MAX(CAST(SUBSTRING(code,3) AS UNSIGNED)),0) as maxnum")
            ->value('maxnum');

        foreach ($rows as $i => $r) {
            $num  = $start + $i + 1;
            $code = 'P-'.str_pad((string)$num, 5, '0', STR_PAD_LEFT);

            $siteId = Site::where('name', $r['site'])->value('id');
            if (!$siteId) {
                $siteId = Site::create(['name' => $r['site'], 'code' => null])->id;
            }

            // generate ukuran dengan 2 desimal
            $dbh   = mt_rand(500, 8000) / 100;  // 5.00 - 80.00 cm
            $h_est = mt_rand(200, 4000) / 100;  // 2.00 - 40.00 m

            // ambil faktor biomassa default berdasar nama lokal (fallback kalau nggak ada)
            $bio = $biomassDefaults[$r['local']] ?? ['bj' => 0.55, 'bef' => 1.30, 'f' => 0.70];

            Tree::updateOrCreate(
                ['code' => $code],
                [
                    // RFID: 12 byte hex, format "XX XX XX ..."
                    'rfid_tag'        => $this->generateHexRfid(),

                    'scientific_name' => $r['sci'],
                    'local_name'      => $r['local'],
                    'family'          => $r['family'],
                    'genus'           => $r['genus'],

                    'site_id'         => $siteId,
                    'site_name'       => $r['site'],

                    'origin'          => 'Planted',
                    'planted_at'      => now()->subYears(rand(1,10))->toDateString(),

                    'gps_lat'         => -6.7 + mt_rand(-3000, 3000) / 10000,
                    'gps_lng'         => 106.9 + mt_rand(-3000, 3000) / 10000,
                    'elevation_mdpl'  => rand(100, 1500),
                    'location_desc'   => 'Blok '.chr(65 + ($i % 6)).' petak '.rand(1,25),

                    // measurements
                    'diameter_dbh_cm' => $dbh,
                    'height_est_m'    => $h_est,

                    // faktor kayu / biomassa
                    'berat_jenis'     => $bio['bj'],
                    'bef_pohon'       => $bio['bef'],
                    'angka_bentuk'    => $bio['f'],

                    // HANYA 4 STATUS VALID
                    'status'          => collect(Tree::STATUSES)->random(),

                    'photo_path'      => null,
                    'created_by'      => null,
                ]
            );
        }
    }

    /**
     * Generate RFID hex seperti reader:
     * contoh: "E2 80 11 70 00 00 02 1B 28 54 0C CF"
     */
    private function generateHexRfid(int $bytesCount = 12): string
    {
        $bytes = [];

        for ($i = 0; $i < $bytesCount; $i++) {
            $byte = strtoupper(str_pad(dechex(random_int(0, 255)), 2, '0', STR_PAD_LEFT));
            $bytes[] = $byte;
        }

        return implode(' ', $bytes);
    }
}
