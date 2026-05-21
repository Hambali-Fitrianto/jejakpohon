<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use App\Models\Task;
use App\Models\Tree;
use App\Models\TreeLog;
use App\Models\TreeLogPhoto;
use App\Models\TreeDamageLocation;
use App\Models\TreeDamageType;
use App\Models\TreeSeverityClass;

class TreeLogSeeder extends Seeder
{
    public function run(): void
    {
        // Ambil task yang aktif / selesai + eager load tree & assignees
        $tasks = Task::with([
                'assignees:id,name',
                'tree:id,berat_jenis,bef_pohon,angka_bentuk',
            ])
            ->whereIn('status', ['in_progress', 'done'])
            ->get();

        // Sampel file foto (opsional)
        $sampleFiles = collect(Storage::disk('public')->files('seeders'))
            ->filter(fn ($p) => preg_match('/\.(jpe?g|png)$/i', $p))
            ->values();

        $hasPhotoModel = class_exists(TreeLogPhoto::class);

        // Master pembobotan X/Y/Z
        $locs = TreeDamageLocation::all()->keyBy('code');
        $types = TreeDamageType::all()->keyBy('code');
        $sevs = TreeSeverityClass::all()->keyBy('code');

        // Cache log terakhir per tree (untuk sync ke tabel trees)
        $latestPerTree = [];

        foreach ($tasks as $task) {
            if ($task->assignees->isEmpty()) {
                continue;
            }

            // Ambil faktor kayu / biomassa dari tree (fallback kalau null)
            $tree = $task->tree ?? Tree::find($task->tree_id);

            $bjDefault  = 0.55; // berat jenis default
            $befDefault = 1.30; // BEF default
            $fDefault   = 0.70; // angka bentuk default

            $bj  = $tree?->berat_jenis  ?? $bjDefault;
            $bef = $tree?->bef_pohon    ?? $befDefault;
            $f   = $tree?->angka_bentuk ?? $fDefault;

            // Banyaknya log per task
            $n = $task->status === 'done' ? rand(2, 3) : rand(1, 2);

            for ($i = $n; $i >= 1; $i--) {
                $who       = $task->assignees->random();
                $checkedAt = now()->subDays($i)->setTime(rand(8, 15), rand(0, 59));

                // DBH & tinggi random
                $dbh   = rand(10, 60) + (rand(0, 99) / 100); // cm
                $hEst  = rand(3, 25) + (rand(0, 99) / 100);  // m

                // ====== HITUNG g, V, Biomassa ======
                $d_m = $dbh / 100.0; // diameter dalam meter

                // g = 1/4 π d²  (m²)
                $basalArea = (pi() * $d_m * $d_m) / 4.0;

                // V = f · g · h (m³)
                $volume = $f * $basalArea * $hEst;

                // Biomassa B (kg) = BJ · V · BEF_pohon
                $biomassKg = $bj * $volume * $bef;

                $basalArea = round($basalArea, 4);
                $volume    = round($volume, 4);
                $biomassKg = round($biomassKg, 2);

                // ====== GENERATE KERUSAKAN X/Y/Z + IK & TLI ======
                $ikItems = [];
                $tliTotal = 0.0;

                // 50% kemungkinan pohon "sehat" tanpa kerusakan
                $hasDamage = (bool) rand(0, 1);

                if ($hasDamage && $locs->isNotEmpty() && $types->isNotEmpty() && $sevs->isNotEmpty()) {
                    // 1–3 kombinasi kerusakan
                    $comboCount = rand(1, 3);
                    for ($c = 0; $c < $comboCount; $c++) {
                        /** @var \App\Models\TreeDamageLocation $loc */
                        $loc = $locs->random();
                        /** @var \App\Models\TreeDamageType $type */
                        $type = $types->random();
                        /** @var \App\Models\TreeSeverityClass $sev */
                        $sev = $sevs->random();

                        $wx = $loc->weight_x ?? 0.0;
                        $wy = $type->weight_y ?? 0.0;
                        $wz = $sev->weight_z ?? 0.0;

                        $ik = round($wx * $wy * $wz, 3);
                        $tliTotal += $ik;

                        $ikItems[] = [
                            'damage_location_id'   => $loc->id,
                            'damage_type_id'       => $type->id,
                            'severity_class_id'    => $sev->id,
                            'damage_location_code' => $loc->code,
                            'damage_type_code'     => $type->code,
                            'severity_code'        => $sev->code,
                            'weight_x'             => $wx,
                            'weight_y'             => $wy,
                            'weight_z'             => $wz,
                            'ik'                   => $ik,
                        ];
                    }
                }

                // Kombinasi pertama (kalau ada) untuk kolom utama
                $firstIk = $ikItems[0] ?? null;

                $damageLocationCode = $firstIk['damage_location_code'] ?? null;
                $damageTypeCode     = $firstIk['damage_type_code']     ?? null;
                $severityCode       = $firstIk['severity_code']        ?? null;
                $weightX            = $firstIk['weight_x']             ?? null;
                $weightY            = $firstIk['weight_y']             ?? null;
                $weightZ            = $firstIk['weight_z']             ?? null;
                $ikValue            = $firstIk['ik']                   ?? null;
                $tliValue           = count($ikItems) ? round($tliTotal, 3) : null;

                // Health condition berdasarkan TLI (kalau ada)
                $healthCondition = null;
                if ($tliValue !== null) {
                    if ($tliValue < 5) {
                        $healthCondition = 'Sehat';
                    } elseif ($tliValue < 10) {
                        $healthCondition = 'Kerusakan ringan';
                    } elseif ($tliValue < 15) {
                        $healthCondition = 'Kerusakan sedang';
                    } else {
                        $healthCondition = 'Kerusakan berat';
                    }
                } else {
                    // fallback random kalau tidak ada kerusakan
                    $healthCondition = ['Sehat', 'Cukup', 'Sakit ringan', 'Perlu pemangkasan'][rand(0, 3)];
                }

                // ====== SIMPAN LOG ======
                $log = TreeLog::create([
                    'tree_id'            => $task->tree_id,
                    'task_id'            => $task->id,
                    'user_id'            => $who->id,
                    'officer_name'       => $who->name,
                    'checked_at'         => $checkedAt,
                    'diameter_dbh_cm'    => $dbh,
                    'height_est_m'       => $hEst,
                    'health_condition'   => $healthCondition,
                    'maintenance_action' => ['Pemangkasan ringan', 'Pembersihan gulma', 'Pemupukan NPK', null][rand(0, 3)],
                    'photo_path'         => null,
                    'notes'              => 'Seed: catatan pemeriksaan.',

                    // IK / TLI & kombinasi pertama
                    'damage_location_code' => $damageLocationCode,
                    'damage_type_code'     => $damageTypeCode,
                    'severity_code'        => $severityCode,
                    'weight_x'             => $weightX,
                    'weight_y'             => $weightY,
                    'weight_z'             => $weightZ,
                    'ik_value'             => $ikValue,
                    'tli_value'            => $tliValue,
                    'ik_items'             => count($ikItems) ? $ikItems : null,

                    // Biomassa
                    'basal_area_m2'        => $basalArea,
                    'volume_m3'            => $volume,
                    'biomass_kg'           => $biomassKg,
                ]);

                // ====== FOTO (OPSIONAL) ======
                if ($hasPhotoModel && $sampleFiles->isNotEmpty()) {
                    $count = rand(0, 3);
                    for ($k = 0; $k < $count; $k++) {
                        $src  = $sampleFiles->random();
                        $ext  = pathinfo($src, PATHINFO_EXTENSION) ?: 'jpg';
                        $dest = 'tree_logs/' . uniqid('seed_', true) . '.' . $ext;

                        Storage::disk('public')->put($dest, Storage::disk('public')->get($src));

                        TreeLogPhoto::create([
                            'tree_log_id' => $log->id,
                            'path'        => $dest, // RELATIVE path, contoh: tree_logs/xxx.jpg
                        ]);

                        // kalau belum ada photo_path utama, pakai yang pertama
                        if (!$log->photo_path) {
                            $log->update(['photo_path' => $dest]);
                        }
                    }
                }

                // Simpan pengukuran terbaru per tree
                $tid = $task->tree_id;
                if (
                    !isset($latestPerTree[$tid]) ||
                    $checkedAt->gt($latestPerTree[$tid]['checked_at'])
                ) {
                    $latestPerTree[$tid] = [
                        'checked_at'      => $checkedAt->copy(),
                        'diameter_dbh_cm' => $dbh,
                        'height_est_m'    => $hEst,
                    ];
                }
            }
        }

        // Sinkronkan DBH & tinggi terakhir ke tabel trees
        foreach ($latestPerTree as $treeId => $v) {
            Tree::where('id', $treeId)->update([
                'diameter_dbh_cm' => $v['diameter_dbh_cm'],
                'height_est_m'    => $v['height_est_m'],
            ]);
        }
    }
}
