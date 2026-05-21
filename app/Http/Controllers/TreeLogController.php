<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Tree;
use App\Models\Task;
use App\Models\TreeLog;
use App\Models\TreeLogPhoto;
use App\Models\TreeDamageLocation;
use App\Models\TreeDamageType;
use App\Models\TreeSeverityClass;

class TreeLogController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Helper upload & URL
    |--------------------------------------------------------------------------
    */

    /** Simpan file ke disk public dan kembalikan PATH RELATIF (mis. tree_logs/abc.jpg). */
    protected function storePublicImage($uploadedFile): string
    {
        // path relatif, mis. "tree_logs/xxx.jpg"
        return $uploadedFile->store('tree_logs', 'public');
    }

    /**
     * Buat child photos dari array file (multi-upload).
     * - Simpan ke TreeLogPhoto
     * - Kalau log belum punya photo_path → pakai foto pertama sebagai cover
     * Return: path foto pertama (kalau ada).
     */
    protected function attachPhotos(TreeLog $log, array $files = []): ?string
    {
        $first = null;
        $index = 0;

        foreach ($files as $file) {
            if (!$file) {
                continue;
            }

            $path = $this->storePublicImage($file);

            TreeLogPhoto::create([
                'tree_log_id' => $log->id,
                'path'        => $path,
            ]);

            if ($first === null) {
                $first = $path;
            }

            // jadikan foto pertama sebagai cover kalau belum ada
            if ($index === 0 && !$log->photo_path) {
                $log->photo_path = $path;
            }

            $index++;
        }

        if ($log->isDirty('photo_path')) {
            $log->save();
        }

        return $first;
    }

    /** Helper: convert relative storage path → public URL (tanpa bergantung APP_URL). */
    protected function toPublicUrl(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        $clean = ltrim(preg_replace('#^/?storage/#', '', $path), '/');

        return '/storage/' . $clean;
    }

    /** Normalisasi nilai ik_items agar selalu array di sisi frontend. */
    protected function normalizeIkItems($raw): array
    {
        if (is_array($raw)) {
            return $raw;
        }

        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? $decoded : [];
        }

        return [];
    }

    /*
    |--------------------------------------------------------------------------
    | Perhitungan IK, TLI, Volume & Biomassa
    |--------------------------------------------------------------------------
    */

    /**
     * Hitung bobot x,y,z + IK per kombinasi, TLI total, volume & biomassa.
     *
     * Input utama: $base['damages'] ATAU $base['ik_items'] (alias).
     *  - Bisa pakai ID (damage_location_id / damage_type_id / severity_class_id)
     *  - Bisa pakai CODE (damage_location_code / damage_type_code / severity_code)
     *
     * Output (ditambah ke $base):
     *  - damage_*_code, weight_x/y/z, ik_value, tli_value
     *  - ik_items (array semua kombinasi)
     *  - health_condition (jika belum diisi)
     *  - basal_area_m2, volume_m3, biomass_kg
     */
    protected function enrichMetrics(Tree $tree, array $base): array
    {
        // =======================
        // 1) Normalisasi kombinasi X/Y/Z
        // =======================

        // 🔧 dukung dua nama field: "damages" dan "ik_items"
        $combosInput = $base['damages'] ?? $base['ik_items'] ?? null;

        $combos      = [];

        // mode array baru: damages/ik_items[ {id/code}, ... ]
        if (is_array($combosInput) && count($combosInput)) {
            foreach ($combosInput as $set) {
                if (!is_array($set)) {
                    continue;
                }

                // normalisasi: empty string -> null
                $locId  = $set['damage_location_id']   ?? null;
                $typeId = $set['damage_type_id']       ?? null;
                $sevId  = $set['severity_class_id']    ?? null;

                $xCode  = $set['damage_location_code'] ?? null;
                $yCode  = $set['damage_type_code']     ?? null;
                $zCode  = $set['severity_code']        ?? null;

                $locId  = ($locId  === '' ? null : $locId);
                $typeId = ($typeId === '' ? null : $typeId);
                $sevId  = ($sevId  === '' ? null : $sevId);

                $xCode  = ($xCode  === '' ? null : $xCode);
                $yCode  = ($yCode  === '' ? null : $yCode);
                $zCode  = ($zCode  === '' ? null : $zCode);

                // kalau semua null → skip (kode '0' TIDAK di-skip karena bukan null)
                if (
                    $locId === null && $typeId === null && $sevId === null &&
                    $xCode === null && $yCode === null && $zCode === null
                ) {
                    continue;
                }

                $combos[] = [
                    'damage_location_id'   => $locId,
                    'damage_type_id'       => $typeId,
                    'severity_class_id'    => $sevId,
                    'damage_location_code' => $xCode,
                    'damage_type_code'     => $yCode,
                    'severity_code'        => $zCode,
                ];
            }
        }

        // fallback: single field (mode lama)
        if (!count($combos)) {
            $locId  = $base['damage_location_id']   ?? null;
            $typeId = $base['damage_type_id']       ?? null;
            $sevId  = $base['severity_class_id']    ?? null;

            $xCode  = $base['damage_location_code'] ?? null;
            $yCode  = $base['damage_type_code']     ?? null;
            $zCode  = $base['severity_code']        ?? null;

            $locId  = ($locId  === '' ? null : $locId);
            $typeId = ($typeId === '' ? null : $typeId);
            $sevId  = ($sevId === '' ? null : $sevId);

            $xCode  = ($xCode  === '' ? null : $xCode);
            $yCode  = ($yCode  === '' ? null : $yCode);
            $zCode  = ($zCode  === '' ? null : $zCode);

            if (
                $locId !== null || $typeId !== null || $sevId !== null ||
                $xCode !== null || $yCode !== null || $zCode !== null
            ) {
                $combos[] = [
                    'damage_location_id'   => $locId,
                    'damage_type_id'       => $typeId,
                    'severity_class_id'    => $sevId,
                    'damage_location_code' => $xCode,
                    'damage_type_code'     => $yCode,
                    'severity_code'        => $zCode,
                ];
            }
        }

        // Tidak ada kombinasi → cuma hitung volume/biomassa
        if (!count($combos)) {
            return $this->enrichVolumeAndBiomass($tree, $base);
        }

        // =======================
        // 2) Hitung bobot & IK
        // =======================
        $comboResults = [];
        $tliTotal     = 0.0;
        $hasIk        = false;

        foreach ($combos as $c) {
            $locId  = $c['damage_location_id'];
            $typeId = $c['damage_type_id'];
            $sevId  = $c['severity_class_id'];

            $xCode  = $c['damage_location_code'];
            $yCode  = $c['damage_type_code'];
            $zCode  = $c['severity_code'];

            $wx = null;
            $wy = null;
            $wz = null;
            $ik = null;

            // Lokasi kerusakan (X)
            $locModel = null;
            if ($locId !== null) {
                $locModel = TreeDamageLocation::find($locId);
            } elseif ($xCode !== null && $xCode !== '') {
                $locModel = TreeDamageLocation::where('code', $xCode)->first();
            }

            if ($locModel) {
                $xCode = $locModel->code;

                // cari kolom bobot yang benar (weight_x / weight / x)
                $rawWx = $locModel->weight_x
                    ?? $locModel->weight
                    ?? $locModel->x
                    ?? null;

                $wx    = $rawWx !== null ? (float) $rawWx : null;
                $locId = $locModel->id;
            }

            // Tipe kerusakan (Y)
            $typeModel = null;
            if ($typeId !== null) {
                $typeModel = TreeDamageType::find($typeId);
            } elseif ($yCode !== null && $yCode !== '') {
                $typeModel = TreeDamageType::where('code', $yCode)->first();
            }

            if ($typeModel) {
                $yCode = $typeModel->code;

                $rawWy = $typeModel->weight_y
                    ?? $typeModel->weight
                    ?? $typeModel->y
                    ?? null;

                $wy     = $rawWy !== null ? (float) $rawWy : null;
                $typeId = $typeModel->id;
            }

            // Tingkat keparahan (Z)
            $sevModel = null;
            if ($sevId !== null) {
                $sevModel = TreeSeverityClass::find($sevId);
            } elseif ($zCode !== null && $zCode !== '') {
                $sevModel = TreeSeverityClass::where('code', $zCode)->first();
            }

            if ($sevModel) {
                $zCode = $sevModel->code;

                $rawWz = $sevModel->weight_z
                    ?? $sevModel->weight
                    ?? $sevModel->z
                    ?? null;

                $wz    = $rawWz !== null ? (float) $rawWz : null;
                $sevId = $sevModel->id;
            }

            // IK hanya dihitung kalau semua bobot ada
            if ($wx !== null && $wy !== null && $wz !== null) {
                $ik       = round($wx * $wy * $wz, 3);
                $tliTotal += $ik;
                $hasIk    = true;
            }

            $comboResults[] = [
                'damage_location_id'   => $locId,
                'damage_type_id'       => $typeId,
                'severity_class_id'    => $sevId,
                'damage_location_code' => $xCode,
                'damage_type_code'     => $yCode,
                'severity_code'        => $zCode,
                'weight_x'             => $wx,
                'weight_y'             => $wy,
                'weight_z'             => $wz,
                'ik'                   => $ik,
            ];
        }

        // simpan SEMUA kombinasi ke ik_items (JSON)
        $base['ik_items'] = $comboResults;

        // ⭐ Deteksi kasus khusus:
        //    - Ada kombinasi (count > 0)
        //    - TIDAK ada IK yang berhasil dihitung ($hasIk = false)
        //    - Semua kombinasinya adalah X = 0 (Tidak ada kerusakan) tanpa type/severity
        $onlyZeroNoDamage = false;
        if (count($comboResults) > 0 && !$hasIk) {
            $onlyZeroNoDamage = true;

            foreach ($comboResults as $cr) {
                $codeX = $cr['damage_location_code'] ?? null;
                $isZeroCode = in_array($codeX, [0, '0', '00'], true);

                if (
                    !$isZeroCode ||
                    !is_null($cr['damage_type_id']) ||
                    !is_null($cr['severity_class_id'])
                ) {
                    $onlyZeroNoDamage = false;
                    break;
                }
            }
        }

        // Kombinasi pertama untuk kolom lama
        $first = $comboResults[0] ?? null;

        $base['damage_location_code'] = $first['damage_location_code'] ?? null;
        $base['damage_type_code']     = $first['damage_type_code']     ?? null;
        $base['severity_code']        = $first['severity_code']        ?? null;
        $base['weight_x']             = $first['weight_x']             ?? null;
        $base['weight_y']             = $first['weight_y']             ?? null;
        $base['weight_z']             = $first['weight_z']             ?? null;
        $base['ik_value']             = $first['ik']                   ?? null;

        // ⭐ TLI:
        //    - kalau ada IK → jumlah IK
        //    - kalau hanya X=0 (Tidak ada kerusakan) → paksa 0
        //    - lainnya → null
        if ($hasIk) {
            $base['tli_value'] = round($tliTotal, 3);
        } elseif ($onlyZeroNoDamage) {
            $base['tli_value'] = 0.0;
        } else {
            $base['tli_value'] = null;
        }

        // 3) Volume & biomassa
        $base = $this->enrichVolumeAndBiomass($tree, $base);

        // 4) Health condition auto (kalau belum diisi)
        if (empty($base['health_condition']) && $base['tli_value'] !== null) {
            $tli = (float) $base['tli_value'];

            if ($tli < 5) {
                $base['health_condition'] = 'Sehat';
            } elseif ($tli < 10) {
                $base['health_condition'] = 'Kerusakan ringan';
            } elseif ($tli < 15) {
                $base['health_condition'] = 'Kerusakan sedang';
            } else {
                $base['health_condition'] = 'Kerusakan berat';
            }
        }

        return $base;
    }

    /** Hitung Basal Area, Volume dan Biomassa. */
    protected function enrichVolumeAndBiomass(Tree $tree, array $base): array
    {
        $dbh = $base['diameter_dbh_cm'] ?? $tree->diameter_dbh_cm;
        $h   = $base['height_est_m']    ?? $tree->height_est_m;

        $basal = null;
        $vol   = null;
        $bio   = null;

        if ($dbh !== null && $h !== null) {
            $dbh = (float) $dbh; // cm
            $h   = (float) $h;   // m

            $d_m   = $dbh / 100.0;
            $basal = (pi() * $d_m * $d_m) / 4.0; // m²

            $f = $tree->angka_bentuk !== null ? (float) $tree->angka_bentuk : null;

            if ($f !== null) {
                $vol = $f * $basal * $h; // m³
            }

            $bj  = $tree->berat_jenis !== null ? (float) $tree->berat_jenis : null;
            $bef = $tree->bef_pohon   !== null ? (float) $tree->bef_pohon   : null;

            if ($bj !== null && $bef !== null && $vol !== null) {
                $bio = $bj * $vol * $bef; // kg (asumsi)
            }
        }

        $base['basal_area_m2'] = $basal !== null ? round($basal, 4) : null;
        $base['volume_m3']     = $vol   !== null ? round($vol, 4)   : null;
        $base['biomass_kg']    = $bio   !== null ? round($bio, 4)   : null;

        return $base;
    }

    /*
    |--------------------------------------------------------------------------
    | Mapping TLI → status pohon
    |--------------------------------------------------------------------------
    */

    /** Mapping TLI → status pohon (string untuk kolom trees.status). */
    protected function statusFromTli(?float $tli): ?string
    {
        if ($tli === null) {
            return null;
        }

        if ($tli < 5) {
            return 'sehat';                 // Sehat
        }
        if ($tli < 10) {
            return 'kerusakan_ringan';      // Kerusakan ringan
        }
        if ($tli < 15) {
            return 'kerusakan_sedang';      // Kerusakan sedang
        }

        return 'kerusakan_berat';           // Kerusakan berat
    }

    /** Update status pohon berdasarkan TLI terbaru log ini. */
    protected function updateTreeStatusFromLog(Tree $tree, ?float $tli): void
    {
        $status = $this->statusFromTli($tli);
        if (!$status) {
            return;
        }

        $tree->status = $status;
               $tree->save();
    }

    /*
    |--------------------------------------------------------------------------
    | SHOW: Detail 1 log (nested) GET /trees/{tree}/logs/{log}
    |--------------------------------------------------------------------------
    */

    public function show(Request $request, Tree $tree, $log)
    {
        $logModel = $tree->logs()
            ->with(['photos' => function ($q) {
                $q->orderBy('id');
            }])
            ->whereKey($log)
            ->firstOrFail();

        $ikItems = $this->normalizeIkItems($logModel->ik_items);

        return Inertia::render('Trees/Logs/Show', [
            'tree' => [
                'id'        => $tree->id,
                'code'      => $tree->code,
                'site_name' => $tree->site_name,
                'photo_url' => $this->toPublicUrl($tree->photo_path),
            ],
            'log' => [
                'id'                 => $logModel->id,
                'checked_at'         => optional($logModel->checked_at)->toIso8601String(),
                'officer_name'       => $logModel->officer_name,
                'diameter_dbh_cm'    => $logModel->diameter_dbh_cm,
                'height_est_m'       => $logModel->height_est_m,
                'health_condition'   => $logModel->health_condition,
                'maintenance_action' => $logModel->maintenance_action,
                'notes'              => $logModel->notes,
                'damage_location_code' => $logModel->damage_location_code,
                'damage_type_code'     => $logModel->damage_type_code,
                'severity_code'        => $logModel->severity_code,
                'weight_x'             => $logModel->weight_x,
                'weight_y'             => $logModel->weight_y,
                'weight_z'             => $logModel->weight_z,
                'ik_value'             => $logModel->ik_value,
                'tli_value'            => $logModel->tli_value,
                'ik_items'             => $ikItems,
                'basal_area_m2'        => $logModel->basal_area_m2,
                'volume_m3'            => $logModel->volume_m3,
                'biomass_kg'           => $logModel->biomass_kg,
                'photo_path'           => $logModel->photo_path,
                'photo_url'            => $this->toPublicUrl($logModel->photo_path),
                'photos'               => $logModel->photos->map(function (TreeLogPhoto $p) {
                    return [
                        'id'   => $p->id,
                        'path' => $p->path,
                        'url'  => $this->toPublicUrl($p->path),
                    ];
                }),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | STORE: Log umum dari halaman Tree
    |--------------------------------------------------------------------------
    */

    public function store(Request $request, Tree $tree)
    {
        $data = $request->validate([
            'checked_at'         => ['nullable','date'],
            'diameter_dbh_cm'    => ['nullable','numeric','min:0'],
            'height_est_m'       => ['nullable','numeric','min:0'],
            'health_condition'   => ['nullable','string','max:191'],
            'maintenance_action' => ['nullable','string','max:191'],
            'notes'              => ['nullable','string'],

            // array kombinasi kerusakan (baru)
            'damages'                        => ['nullable','array'],
            'damages.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'damages.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'damages.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'damages.*.damage_location_code' => ['nullable','string','max:4'],
            'damages.*.damage_type_code'     => ['nullable','string','max:4'],
            'damages.*.severity_code'        => ['nullable','string','max:4'],

            // alias "ik_items"
            'ik_items'                        => ['nullable','array'],
            'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
            'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
            'ik_items.*.severity_code'        => ['nullable','string','max:4'],

            // single (lama + id baru, fallback)
            'damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'damage_location_code' => ['nullable','string','max:4'],
            'damage_type_code'     => ['nullable','string','max:4'],
            'severity_code'        => ['nullable','string','max:4'],

            // foto
            'photo_path'    => ['nullable','string','max:191'],
            'photo_file'    => ['nullable','image','max:5120'],
            'photo_files'   => ['nullable','array'],
            'photo_files.*' => ['nullable','image','max:5120'],
        ]);

        $user    = auth()->user();
        $metrics = $this->enrichMetrics($tree, $data);

        $log = TreeLog::create([
            'tree_id'            => $tree->id,
            'task_id'            => null,
            'user_id'            => $user?->id,
            'officer_name'       => $user?->name ?: $request->input('officer_name'),
            'checked_at'         => $metrics['checked_at'] ?? now(),
            'diameter_dbh_cm'    => $metrics['diameter_dbh_cm'] ?? null,
            'height_est_m'       => $metrics['height_est_m'] ?? null,
            'health_condition'   => $metrics['health_condition'] ?? null,
            'maintenance_action' => $metrics['maintenance_action'] ?? null,
            'notes'              => $metrics['notes'] ?? null,
            'damage_location_code' => $metrics['damage_location_code'] ?? null,
            'damage_type_code'     => $metrics['damage_type_code'] ?? null,
            'severity_code'        => $metrics['severity_code'] ?? null,
            'weight_x'             => $metrics['weight_x'] ?? null,
            'weight_y'             => $metrics['weight_y'] ?? null,
            'weight_z'             => $metrics['weight_z'] ?? null,
            'ik_value'             => $metrics['ik_value'] ?? null,
            'tli_value'            => $metrics['tli_value'] ?? null,
            'ik_items'             => $metrics['ik_items'] ?? null,
            'basal_area_m2'        => $metrics['basal_area_m2'] ?? null,
            'volume_m3'            => $metrics['volume_m3'] ?? null,
            'biomass_kg'           => $metrics['biomass_kg'] ?? null,
        ]);

        // foto single
        if ($request->hasFile('photo_file')) {
            $path = $this->storePublicImage($request->file('photo_file'));
            $log->photo_path = $path;
            $log->save();

            TreeLogPhoto::create([
                'tree_log_id' => $log->id,
                'path'        => $path,
            ]);
        }

        // foto multiple
        if ($request->hasFile('photo_files')) {
            $this->attachPhotos($log, $request->file('photo_files'));
        }

        $this->updateTreeStatusFromLog(
            $tree,
            $log->tli_value !== null ? (float) $log->tli_value : null
        );

        return back()->with('success', 'Log saved.');
    }

    /*
    |--------------------------------------------------------------------------
    | STORE: Log dari halaman Task (assignee/admin)
    |--------------------------------------------------------------------------
    */

    public function storeForTask(Request $request, Task $task)
    {
        $user = auth()->user();

        // hanya admin atau inspector yang ditugaskan
        if (!$user->isAdmin()) {
            $isAssignee = $task->assignees()->where('users.id', $user->id)->exists();
            abort_unless($isAssignee, 403, 'Only assigned inspectors can add logs.');
        }

        // task harus aktif
        abort_if(!in_array($task->status, ['open', 'in_progress'], true), 422, 'Task is not active.');

        $data = $request->validate([
            'checked_at'         => ['nullable','date'],
            'diameter_dbh_cm'    => ['nullable','numeric','min:0'],
            'height_est_m'       => ['nullable','numeric','min:0'],
            'health_condition'   => ['nullable','string','max:191'],
            'maintenance_action' => ['nullable','string','max:191'],
            'notes'              => ['nullable','string'],

            'damages'                        => ['nullable','array'],
            'damages.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'damages.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'damages.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'damages.*.damage_location_code' => ['nullable','string','max:4'],
            'damages.*.damage_type_code'     => ['nullable','string','max:4'],
            'damages.*.severity_code'        => ['nullable','string','max:4'],

            // alias ik_items
            'ik_items'                        => ['nullable','array'],
            'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
            'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
            'ik_items.*.severity_code'        => ['nullable','string','max:4'],

            'damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'damage_location_code' => ['nullable','string','max:4'],
            'damage_type_code'     => ['nullable','string','max:4'],
            'severity_code'        => ['nullable','string','max:4'],

            'photo_path'    => ['nullable','string','max:191'],
            'photo_file'    => ['nullable','image','max:5120'],
            'photo_files'   => ['nullable','array'],
            'photo_files.*' => ['nullable','image','max:5120'],
        ]);

        $tree    = $task->tree ?? Tree::findOrFail($task->tree_id);
        $metrics = $this->enrichMetrics($tree, $data);

        $log = TreeLog::create([
            'tree_id'            => $tree->id,
            'task_id'            => $task->id,
            'user_id'            => $user?->id,
            'officer_name'       => $user?->name ?: $request->input('officer_name'),
            'checked_at'         => $metrics['checked_at'] ?? now(),
            'diameter_dbh_cm'    => $metrics['diameter_dbh_cm'] ?? null,
            'height_est_m'       => $metrics['height_est_m'] ?? null,
            'health_condition'   => $metrics['health_condition'] ?? null,
            'maintenance_action' => $metrics['maintenance_action'] ?? null,
            'notes'              => $metrics['notes'] ?? null,
            'damage_location_code' => $metrics['damage_location_code'] ?? null,
            'damage_type_code'     => $metrics['damage_type_code'] ?? null,
            'severity_code'        => $metrics['severity_code'] ?? null,
            'weight_x'             => $metrics['weight_x'] ?? null,
            'weight_y'             => $metrics['weight_y'] ?? null,
            'weight_z'             => $metrics['weight_z'] ?? null,
            'ik_value'             => $metrics['ik_value'] ?? null,
            'tli_value'            => $metrics['tli_value'] ?? null,
            'ik_items'             => $metrics['ik_items'] ?? null,
            'basal_area_m2'        => $metrics['basal_area_m2'] ?? null,
            'volume_m3'            => $metrics['volume_m3'] ?? null,
            'biomass_kg'           => $metrics['biomass_kg'] ?? null,
        ]);

        // foto single
        if ($request->hasFile('photo_file')) {
            $path = $this->storePublicImage($request->file('photo_file'));
            $log->photo_path = $path;
            $log->save();

            TreeLogPhoto::create([
                'tree_log_id' => $log->id,
                'path'        => $path,
            ]);
        }

        // foto multiple
        if ($request->hasFile('photo_files')) {
            $this->attachPhotos($log, $request->file('photo_files'));
        }

        // kalau task masih open, otomatis jadi in_progress
        if ($task->status === 'open') {
            $task->update([
                'status'     => 'in_progress',
                'updated_by' => $user?->id,
            ]);
        }

        $this->updateTreeStatusFromLog(
            $tree,
            $log->tli_value !== null ? (float) $log->tli_value : null
        );

        return back()->with('success', 'Log saved.');
    }
}
