<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use App\Models\Tree;
use App\Models\Site;
use App\Models\TreeDamageLocation;
use App\Models\TreeDamageType;
use App\Models\TreeSeverityClass;
use App\Models\TreeLog;
use App\Models\TreeOrigin; // 🔹 origin master
use App\Models\TreeLogPhoto; // 🔹 foto multi untuk log
use Illuminate\Support\Facades\Log;
use Throwable;

class TreeLLLController extends Controller
{
    public function index(Request $request)
    {
        $q          = trim((string) $request->get('q', ''));
        $status     = $request->get('status');
        $site       = $request->get('site');     // legacy (nama site)
        $siteId     = $request->get('site_id');  // baru (pakai id site)
        $localName  = $request->get('local_name'); // 🔹 filter baru: nama lokal

        // Default tampil semua; hanya filter ke assigned jika ?assigned=1
        $assigned = $request->boolean('assigned') || $request->boolean('assigned_only');

        $query = Tree::query()
            ->search($q)
            ->status($status)
            ->site($site)        // legacy by name (opsional)
            ->siteId($siteId)    // filter area by site_id (baru)
            ->when($localName, function ($qq) use ($localName) {
                // exact match nama lokal
                $qq->where('local_name', $localName);
            })
            ->with([
                'logs' => function ($q) {
                    $q->orderByDesc('checked_at')
                        ->orderByDesc('id');
                },
                'site:id,name',
            ])
            ->orderBy('code');

        if ($assigned && auth()->check()) {
            $userId = auth()->id();
            $query->whereHas('tasks', function ($t) use ($userId) {
                $t->whereIn('status', ['open', 'in_progress'])
                    ->whereHas('assignees', function ($a) use ($userId) {
                        $a->where('users.id', $userId);
                    });
            });
        }

        $rows = $query->paginate(12)->withQueryString();

        // 🔹 total semua pohon (aktif, tanpa filter)
        $totalAll = Tree::whereNull('deleted_at')->count();

        // 🔹 options Nama Lokal distinct (untuk dropdown filter di FE)
        $localNameOptions = Tree::select('local_name')
            ->whereNotNull('local_name')
            ->where('local_name', '!=', '')
            ->distinct()
            ->orderBy('local_name')
            ->pluck('local_name');

        // Inject photo_url RELATIF + pakai DBH & tinggi dari LOG TERAKHIR kalau ada
        $rows->getCollection()->transform(function (Tree $t) {
            $clean = $t->photo_path
                ? ltrim(preg_replace('#^/?storage/#', '', $t->photo_path), '/')
                : null;
            $publicUrl = $clean ? '/storage/' . $clean : null;

            // ==== ambil log terakhir (berdasar checked_at, fallback created_at)====
            $latestLog = $t->logs
                ? $t->logs->sortByDesc(function ($log) {
                    return $log->checked_at ?? $log->created_at ?? $log->id;
                })->first()
                : null;

            $latestDbh    = $latestLog?->diameter_dbh_cm ?? $t->diameter_dbh_cm;
            $latestHeight = $latestLog?->height_est_m    ?? $t->height_est_m;

            return [
                'id'               => $t->id,
                'code'             => $t->code,
                'rfid_tag'         => $t->rfid_tag,
                'scientific_name'  => $t->scientific_name,
                'local_name'       => $t->local_name,

                // status enum + label Indonesia (Tree::status_label accessor)
                'status'           => $t->status,
                'status_label'     => $t->status_label,

                // measurements → SUDAH pakai nilai terbaru dari log (kalau nanti dibutuhkan)
                'diameter_dbh_cm'  => $latestDbh,
                'height_est_m'     => $latestHeight,

                // faktor biomassa (tetap dari tabel trees)
                'berat_jenis'      => $t->berat_jenis,
                'bef_pohon'        => $t->bef_pohon,
                'angka_bentuk'     => $t->angka_bentuk,

                // untuk filter (tidak ditampilkan di card)
                'site_id'          => $t->site_id,
                'site_name'        => $t->site_name,

                // ✅ koordinat untuk Position — 7 desimal biar sama dengan detail
                'gps_lat'          => $t->gps_lat,
                'gps_lng'          => $t->gps_lng,
                'position_label'   => ($t->gps_lat !== null && $t->gps_lng !== null)
                    ? sprintf('%.7f, %.7f', $t->gps_lat, $t->gps_lng)
                    : null,

                // ✅ lokasi deskriptif (Blok A petak 6)
                'location_desc'    => $t->location_desc,

                // foto
                'photo_path'       => $t->photo_path,
                'photo_url'        => $publicUrl,
            ];
        });

        return Inertia::render('Trees/Index', [
            'rows'    => $rows,
            'filters' => [
                'q'          => $q,
                'status'     => $status,
                'site'       => $site,
                'site_id'    => $siteId,
                'local_name' => $localName,          // 🔹 kirim ke FE
                'assigned'   => $assigned ? 1 : 0,
            ],
            // dropdown master Area/Site
            'siteOptions' => Site::ordered()->get(['id','name']),
            // dropdown master Nama Lokal
            'localNameOptions' => $localNameOptions,
            // legacy list nama (kalau UI lama masih pakai)
            'sites' => Tree::select('site_name')
                ->whereNotNull('site_name')
                ->distinct()
                ->orderBy('site_name')
                ->pluck('site_name'),
            // 🔹 summary jumlah pohon
            'summary' => [
                'total_all'     => $totalAll,
                'current_total' => $rows->total(),
                'is_trash'      => false,
            ],
        ]);
    }

    /**
     * List pohon yang sudah di-soft delete (trash).
     */
    public function trash(Request $request)
    {
        $q          = trim((string) $request->get('q', ''));
        $status     = $request->get('status');
        $site       = $request->get('site');     // legacy (nama site)
        $siteId     = $request->get('site_id');  // baru (pakai id site)
        $localName  = $request->get('local_name');

        $query = Tree::onlyTrashed()
            ->search($q)
            ->status($status)
            ->site($site)
            ->siteId($siteId)
            ->when($localName, function ($qq) use ($localName) {
                $qq->where('local_name', $localName);
            })
            ->with([
                'logs' => function ($q) {
                    $q->orderByDesc('checked_at')
                        ->orderByDesc('id');
                },
                'site:id,name',
            ])
            ->orderBy('code');

        $rows = $query->paginate(12)->withQueryString();

        // total semua pohon yang ada di trash
        $totalAll = Tree::onlyTrashed()->count();

        // options Nama Lokal di trash
        $localNameOptions = Tree::onlyTrashed()
            ->select('local_name')
            ->whereNotNull('local_name')
            ->where('local_name', '!=', '')
            ->distinct()
            ->orderBy('local_name')
            ->pluck('local_name');

        // transform sama dengan index()
        $rows->getCollection()->transform(function (Tree $t) {
            $clean = $t->photo_path
                ? ltrim(preg_replace('#^/?storage/#', '', $t->photo_path), '/')
                : null;
            $publicUrl = $clean ? '/storage/' . $clean : null;

            $latestLog = $t->logs
                ? $t->logs->sortByDesc(function ($log) {
                    return $log->checked_at ?? $log->created_at ?? $log->id;
                })->first()
                : null;

            $latestDbh    = $latestLog?->diameter_dbh_cm ?? $t->diameter_dbh_cm;
            $latestHeight = $latestLog?->height_est_m    ?? $t->height_est_m;

            return [
                'id'               => $t->id,
                'code'             => $t->code,
                'rfid_tag'         => $t->rfid_tag,
                'scientific_name'  => $t->scientific_name,
                'local_name'       => $t->local_name,
                'status'           => $t->status,
                'status_label'     => $t->status_label,
                'diameter_dbh_cm'  => $latestDbh,
                'height_est_m'     => $latestHeight,
                'berat_jenis'      => $t->berat_jenis,
                'bef_pohon'        => $t->bef_pohon,
                'angka_bentuk'     => $t->angka_bentuk,
                'site_id'          => $t->site_id,
                'site_name'        => $t->site_name,
                'gps_lat'          => $t->gps_lat,
                'gps_lng'          => $t->gps_lng,
                'position_label'   => ($t->gps_lat !== null && $t->gps_lng !== null)
                    ? sprintf('%.7f, %.7f', $t->gps_lat, $t->gps_lng)
                    : null,
                'location_desc'    => $t->location_desc,
                'photo_path'       => $t->photo_path,
                'photo_url'        => $publicUrl,
            ];
        });

        return Inertia::render('Trees/Index', [
            'rows'    => $rows,
            'filters' => [
                'q'          => $q,
                'status'     => $status,
                'site'       => $site,
                'site_id'    => $siteId,
                'local_name' => $localName,
                'assigned'   => 0,
            ],
            'siteOptions' => Site::ordered()->get(['id','name']),
            'localNameOptions' => $localNameOptions,
            'sites' => Tree::onlyTrashed()
                ->select('site_name')
                ->whereNotNull('site_name')
                ->distinct()
                ->orderBy('site_name')
                ->pluck('site_name'),
            'summary' => [
                'total_all'     => $totalAll,
                'current_total' => $rows->total(),
                'is_trash'      => true,
            ],
        ]);
    }

    /**
     * Restore 1 pohon dari trash (soft delete).
     */
    public function restore($tree)
    {
        $tree = Tree::withTrashed()->findOrFail($tree);

        $tree->restore();

        return redirect()
            ->back()
            ->with('success', 'Tree berhasil direstore.');
    }

    /**
     * Hapus permanen 1 pohon (force delete).
     * Hati-hati: data tidak bisa dikembalikan.
     */
    public function forceDelete($tree)
    {
        $tree = Tree::withTrashed()->findOrFail($tree);

        // Jika mau, bisa sekalian force delete relasi di sini
        // misal:
        // $tree->logs()->delete();
        // $tree->tasks()->delete();

        $tree->forceDelete();

        return redirect()
            ->back()
            ->with('success', 'Tree dihapus permanen.');
    }

    /**
     * Form create tree.
     */
    public function create(Request $request)
    {
        $rfidRaw  = $request->query('rfid');
        $rfidNorm = $rfidRaw ? Tree::normalizeUid($rfidRaw) : null;

        // Kalau normalisasi kosong, pakai raw saja (biar nggak blank)
        $prefillRfid = $rfidNorm !== null && $rfidNorm !== ''
            ? $rfidNorm
            : $rfidRaw;

        return Inertia::render('Trees/Create', [
            'siteOptions' => Site::ordered()->get(['id','name']),
            // 🔹 kirim master origin ke FE
            'originOptions' => TreeOrigin::orderBy('name')->get([
                'id',
                'code',
                'name',
            ]),
            // dipakai di form sebagai nilai awal ID RFID Tag
            'prefill' => [
                'rfid_tag'     => $prefillRfid,
                'rfid_tag_raw' => $rfidRaw,
            ],
            // master kerusakan untuk dropdown X/Y/Z di form inventaris
            'damageLocations' => TreeDamageLocation::orderBy('code')
                ->get(['id', 'code', 'name']),
            'damageTypes' => TreeDamageType::orderBy('code')
                ->get(['id', 'code', 'name']),
            'severityClasses' => TreeSeverityClass::orderBy('code')
                ->get(['id', 'code', 'min_percent', 'max_percent']),
        ]);
    }

    /**
     * STEP 1: Quick store — simpan dulu Kode Pohon + RFID (+ optional site),
     * tanpa detail lain.
     */
    public function quickStore(Request $request)
    {
        $log = Log::channel('createtree');

        $audit = [
            'actor_id'    => auth()->id(),
            'actor_name'  => optional(auth()->user())->name,
            'ip'          => $request->ip(),
            'ua'          => (string) $request->header('User-Agent'),
            'ts'          => now()->toIso8601String(),
            'route'       => 'trees.quickStore',
        ];

        try {
            // Normalisasi UID
            $rawUid  = $request->input('rfid_tag');
            $normUid = Tree::normalizeUid($rawUid);
            $request->merge(['rfid_tag' => $normUid]);

            if ($normUid === '') {
                $log->warning('tree.quick_create.uid_invalid', $audit + [
                    'rfid_tag_raw' => $rawUid,
                ]);

                return back()
                    ->withErrors([
                        'rfid_tag' => 'UID RFID tidak valid. Silakan scan ulang tag RFID-nya.',
                    ])
                    ->withInput($request->all());
            }

            $log->info('tree.quick_create.attempt', $audit + [
                'rfid_tag_raw' => $rawUid,
                'rfid_tag'     => $normUid,
                'site_id'      => $request->input('site_id'),
            ]);

            // Validasi minimal
            $data = $request->validate([
                'rfid_tag' => [
                    'required', 'string', 'max:191',
                    Rule::unique('trees', 'rfid_tag')->whereNull('deleted_at'),
                ],
                'site_id'  => ['nullable', 'integer', 'exists:sites,id'],
            ]);

            $siteName = null;
            if (!empty($data['site_id'])) {
                $site = Site::find($data['site_id']);
                if ($site) {
                    $siteName = $site->name;
                }
            }

            // Generate kode pohon "P-00001"
            $code = $this->generateNextCode();

            $tree = Tree::create([
                'code'       => $code,
                'rfid_tag'   => $data['rfid_tag'],
                'site_id'    => $data['site_id'] ?? null,
                'site_name'  => $siteName,
                'status'     => 'sehat',      // default
                'created_by' => auth()->id(),
            ]);

            $log->info('tree.quick_create.success', $audit + [
                'tree_id'  => $tree->id,
                'code'     => $tree->code,
                'rfid_tag' => $tree->rfid_tag,
                'site_id'  => $tree->site_id,
            ]);

            // 🔹 BALAS JSON kalau request-nya AJAX / expectsJson
            if ($request->expectsJson()) {
                return response()->json([
                    'tree'     => [
                        'id'       => $tree->id,
                        'code'     => $tree->code,
                        'rfid_tag' => $tree->rfid_tag,
                    ],
                    'edit_url' => route('trees.edit', $tree),
                ]);
            }

            // 🔹 Fallback: redirect biasa
            return redirect()
                ->route('trees.edit', $tree->id)
                ->with('success', 'RFID & kode pohon tersimpan. Silakan lengkapi data pohon.');
        } catch (ValidationException $e) {
            $log->warning('tree.quick_create.validation_failed', $audit + [
                'errors' => $e->errors(),
                'input'  => $request->all(),
            ]);
            throw $e;
        } catch (Throwable $e) {
            $log->error('tree.quick_create.exception', $audit + [
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
            ]);

            return back()
                ->withInput($request->all())
                ->with('error', 'Gagal menyimpan RFID & kode pohon. Coba lagi atau hubungi admin.');
        }
    }

    /**
     * STEP 2: Store full + logging ke channel 'createtree'
     *
     * Tambahan:
     * - photo_file         → foto profil pohon (kolom trees.photo_path)
     * - log_photo_files[]  → foto monitoring awal (TreeLogPhoto, muncul di Riwayat Monitoring)
     */
    public function store(Request $request)
    {
        $logChannel = Log::channel('createtree');

        $audit = [
            'actor_id'    => auth()->id(),
            'actor_name'  => optional(auth()->user())->name,
            'ip'          => $request->ip(),
            'ua'          => (string) $request->header('User-Agent'),
            'ts'          => now()->toIso8601String(),
            'route'       => 'trees.store',
        ];

        try {
            // 🔒 Normalisasi UID ke format yang konsisten sebelum validasi UNIQUE
            $rawUid  = $request->input('rfid_tag');
            $normUid = Tree::normalizeUid($rawUid);
            $request->merge(['rfid_tag' => $normUid]);

            if ($normUid === '') {
                $logChannel->warning('tree.create.uid_invalid', $audit + [
                    'rfid_tag_raw' => $rawUid,
                ]);

                return back()
                    ->withErrors([
                        'rfid_tag' => 'UID RFID tidak valid. Silakan scan ulang tag RFID-nya.',
                    ])
                    ->withInput($request->except(['photo_file', 'log_photo_files']));
            }

            $logChannel->info('tree.create.attempt', $audit + [
                'rfid_tag_raw' => $rawUid,
                'rfid_tag'     => $normUid,
                'site_id'      => $request->input('site_id'),
                'has_photo'    => $request->hasFile('photo_file'),
                'has_log_photos' => $request->hasFile('log_photo_files'),
            ]);

            // ✅ Validasi
            $data = $request->validate([
                'rfid_tag'        => [
                    'required', 'string', 'max:191',
                    // unique hanya untuk baris aktif (deleted_at NULL)
                    Rule::unique('trees', 'rfid_tag')->whereNull('deleted_at'),
                ],
                'scientific_name' => ['nullable', 'string', 'max:191'],
                'local_name'      => ['nullable', 'string', 'max:191'],
                'family'          => ['nullable', 'string', 'max:191'],
                'genus'           => ['nullable', 'string', 'max:191'],

                // master site (baru) + fallback nama manual (lama)
                'site_id'         => ['nullable','integer','exists:sites,id'],
                'site_name'       => ['nullable', 'string', 'max:191'],

                // 🔹 master origin
                'origin_id'       => ['nullable','integer','exists:tree_origins,id'],
                'origin'          => ['nullable', 'string', 'max:191'],
                'planted_at'      => ['nullable', 'date'],

                // koordinat
                'gps_lat'         => ['nullable', 'numeric', 'between:-90,90'],
                'gps_lng'         => ['nullable', 'numeric', 'between:-180,180'],
                'elevation_mdpl'  => ['nullable', 'integer', 'min:0', 'max:10000'],
                'location_desc'   => ['nullable', 'string'],

                // measurements
                'diameter_dbh_cm' => ['nullable', 'numeric', 'between:0,999.99'],
                'height_est_m'    => ['nullable', 'numeric', 'between:0,999.99'],

                // faktor biomassa
                'berat_jenis'     => ['nullable', 'numeric', 'min:0'],
                'bef_pohon'       => ['nullable', 'numeric', 'between:0,10'],
                'angka_bentuk'    => ['nullable', 'numeric', 'between:0,5'],

                // status TLI (opsional; default sehat di DB / code)
                'status'          => ['nullable', Rule::in(Tree::STATUSES)],
                'photo_path'      => ['nullable', 'string', 'max:191'],
                'photo_file'      => ['nullable', 'image', 'max:5120'],

                // 🔹 Foto monitoring awal (multi)
                'log_photo_files'   => ['nullable', 'array'],
                'log_photo_files.*' => ['nullable', 'image', 'max:5120'],

                // 🔹 Kerusakan awal (opsional) → dipakai untuk log awal (format baru)
                'ik_items'                        => ['nullable','array'],
                'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
                'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
                'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
                'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
                'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
                'ik_items.*.severity_code'        => ['nullable','string','max:4'],

                // 🔁 Legacy single-field X/Y/Z (kalau FE lama belum pakai ik_items)
                'damage_location_code'            => ['nullable','string','max:4'],
                'damage_type_code'                => ['nullable','string','max:4'],
                'severity_code'                   => ['nullable','string','max:4'],
            ]);

            // isi site_name dari master jika site_id dipilih & site_name kosong
            if (!empty($data['site_id']) && empty($data['site_name'])) {
                $site = Site::find($data['site_id']);
                if ($site) {
                    $data['site_name'] = $site->name;
                    $logChannel->info('tree.create.autofill_site_name', $audit + [
                        'site_id'   => $data['site_id'],
                        'site_name' => $data['site_name'],
                    ]);
                }
            }

            // 🔹 isi origin (teks) dari master kalau origin_id diisi & origin kosong
            if (!empty($data['origin_id']) && empty($data['origin'])) {
                $origin = TreeOrigin::find($data['origin_id']);
                if ($origin) {
                    $data['origin'] = $origin->name;
                    $logChannel->info('tree.create.autofill_origin', $audit + [
                        'origin_id' => $data['origin_id'],
                        'origin'    => $data['origin'],
                    ]);
                }
            }

            // Simpan RELATIVE path (contoh: trees/abc.jpg) untuk foto profil
            if ($request->hasFile('photo_file')) {
                $file = $request->file('photo_file');
                $path = $file->store('trees', 'public');
                $data['photo_path'] = $path;

                $logChannel->info('tree.create.photo_saved', $audit + [
                    'photo_path' => $path,
                    'mime'       => $file->getMimeType(),
                    'size'       => $file->getSize(),
                    'original'   => $file->getClientOriginalName(),
                ]);
            }

            // kalau status tidak dikirim → pakai default sehat
            if (empty($data['status'])) {
                $data['status'] = 'sehat';
            }

            // Generator kode "P-00001"
            $code = $this->generateNextCode();

            // Create
            $tree = Tree::create($data + [
                'code'       => $code,
                'created_by' => auth()->id(),
            ]);

            // 🔹 Kalau user isi "Kerusakan awal" / DBH/Tinggi, buat log awal (tanpa foto dulu)
            $inventoryLog = $this->createInitialDamageLogIfAny($tree, $request);

            // 🔹 Kalau ada foto monitoring awal → pastikan ada log lalu tempel fotonya
            $logForPhotos = $inventoryLog;

            if (!$logForPhotos && $request->hasFile('log_photo_files')) {
                // coba cari log inventaris awal (task_id null) kalau sudah ada
                $logForPhotos = TreeLog::where('tree_id', $tree->id)
                    ->whereNull('task_id')
                    ->orderBy('checked_at')
                    ->orderBy('id')
                    ->first();

                if (!$logForPhotos) {
                    // belum ada sama sekali → buat log kosong sekadar untuk foto
                    $user = $request->user();
                    $logForPhotos = TreeLog::create([
                        'tree_id'      => $tree->id,
                        'task_id'      => null,
                        'user_id'      => $user?->id,
                        'officer_name' => $user?->name,
                        'checked_at'   => now(),
                    ]);
                }
            }

            if ($logForPhotos && $request->hasFile('log_photo_files')) {
                $this->attachLogPhotos($logForPhotos, $request->file('log_photo_files'));
            }

            $logChannel->info('tree.create.success', $audit + [
                'tree_id'  => $tree->id,
                'code'     => $tree->code,
                'rfid_tag' => $tree->rfid_tag,
                'site_id'  => $tree->site_id,
                'status'   => $tree->status,
            ]);

            return redirect()
                ->route('trees.show', $tree->id)
                ->with('success', 'Tree created.');
        } catch (ValidationException $e) {
            $logChannel->warning('tree.create.validation_failed', $audit + [
                'errors' => $e->errors(),
                'input'  => $request->except(['photo_file', 'log_photo_files']),
            ]);
            throw $e;
        } catch (Throwable $e) {
            $logChannel->error('tree.create.exception', $audit + [
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
            ]);

            return back()
                ->withInput($request->except(['photo_file', 'log_photo_files']))
                ->with('error', 'Terjadi kesalahan saat membuat tree. Coba lagi atau hubungi admin.');
        }
    }

    public function show(Request $request, Tree $tree)
    {
        $user = $request->user();
        $role = $user?->role;

        $isAdmin     = $role === 'admin';
        $isInspector = $role === 'inspector';

        $tree->load([
            'logs' => fn($q) => $q->orderByDesc('checked_at'),
            'logs.photos',
            'tasks.assignees' => fn($q) =>
                $q->select('users.id', 'users.name', 'users.username', 'users.role as role'),
            'site:id,name',
        ]);

        $toPublicUrl = function (?string $path) {
            if (!$path) return null;
            $clean = ltrim(preg_replace('#^/?storage/#', '', $path), '/');
            return '/storage/' . $clean;
        };

        // ================= BIOMASSA =================

        // 1) biomassa master dari tabel trees
        $masterBiomass = Tree::computeBiomass(
            $tree->diameter_dbh_cm !== null ? (float) $tree->diameter_dbh_cm : null,
            $tree->height_est_m    !== null ? (float) $tree->height_est_m    : null,
            $tree->berat_jenis     !== null ? (float) $tree->berat_jenis     : null,
            $tree->bef_pohon       !== null ? (float) $tree->bef_pohon       : null,
            $tree->angka_bentuk    !== null ? (float) $tree->angka_bentuk    : null,
        );

        // 2) cari log terakhir
        $latestLog = $tree->logs
            ? $tree->logs->sortByDesc(function ($log) {
                return $log->checked_at ?? $log->created_at ?? $log->id;
            })->first()
            : null;

        // 3) biomassa "terakhir"
        $biomassLatest = null;

        if ($latestLog) {
            if ($latestLog->basal_area_m2 !== null ||
                $latestLog->volume_m3    !== null ||
                $latestLog->biomass_kg   !== null) {
                $biomassLatest = [
                    'source'            => 'log',
                    'source_log_id'     => $latestLog->id,
                    'diameter_dbh_cm'   => $latestLog->diameter_dbh_cm,
                    'height_est_m'      => $latestLog->height_est_m,
                    'g_m2'              => $latestLog->basal_area_m2,
                    'volume_m3'         => $latestLog->volume_m3,
                    'biomass_kg'        => $latestLog->biomass_kg,
                ];
            } else {
                $calcFromLog = Tree::computeBiomass(
                    $latestLog->diameter_dbh_cm !== null ? (float) $latestLog->diameter_dbh_cm : null,
                    $latestLog->height_est_m    !== null ? (float) $latestLog->height_est_m    : null,
                    $tree->berat_jenis          !== null ? (float) $tree->berat_jenis          : null,
                    $tree->bef_pohon            !== null ? (float) $tree->bef_pohon            : null,
                    $tree->angka_bentuk         !== null ? (float) $tree->angka_bentuk         : null,
                );

                if ($calcFromLog) {
                    $biomassLatest = [
                        'source'            => 'log',
                        'source_log_id'     => $latestLog->id,
                        'diameter_dbh_cm'   => $latestLog->diameter_dbh_cm,
                        'height_est_m'      => $latestLog->height_est_m,
                        'g_m2'              => $calcFromLog['g_m2'],
                        'volume_m3'         => $calcFromLog['volume_m3'],
                        'biomass_kg'        => $calcFromLog['biomass_kg'],
                    ];
                }
            }
        }

        // 4) kalau belum ada log / gagal hitung, fallback ke master
        if (!$biomassLatest && $masterBiomass) {
            $biomassLatest = [
                'source'            => 'master',
                'source_log_id'     => null,
                'diameter_dbh_cm'   => $tree->diameter_dbh_cm,
                'height_est_m'      => $tree->height_est_m,
                'g_m2'              => $masterBiomass['g_m2'],
                'volume_m3'         => $masterBiomass['volume_m3'],
                'biomass_kg'        => $masterBiomass['biomass_kg'],
            ];
        }

        // ================= TASKS untuk inspector ==================

        $allTasks = $tree->tasks ?? collect();

        $activeTasks = $allTasks->filter(function ($t) {
            return in_array($t->status, ['open', 'in_progress'], true);
        })->values();

        $myActiveTasks = collect();
        if ($user) {
            $myActiveTasks = $activeTasks->filter(function ($t) use ($user) {
                return $t->assignees->contains('id', $user->id);
            })->values();
        }

        return Inertia::render('Trees/Show', [
            'item' => [
                'id'              => $tree->id,
                'code'            => $tree->code,
                'rfid_tag'        => $tree->rfid_tag,

                'scientific_name' => $tree->scientific_name,
                'local_name'      => $tree->local_name,
                'family'          => $tree->family,
                'genus'           => $tree->genus,

                'site_id'         => $tree->site_id,
                'site_name'       => $tree->site_name,
                'site_label'      => $tree->site?->name,
                'origin'          => $tree->origin,
                'planted_at'      => optional($tree->planted_at)->format('Y-m-d'),

                'gps_lat'         => $tree->gps_lat,
                'gps_lng'         => $tree->gps_lng,
                'elevation_mdpl'  => $tree->elevation_mdpl,

                'diameter_dbh_cm' => $tree->diameter_dbh_cm,
                'height_est_m'    => $tree->height_est_m,

                // faktor biomassa
                'berat_jenis'     => $tree->berat_jenis,
                'bef_pohon'       => $tree->bef_pohon,
                'angka_bentuk'    => $tree->angka_bentuk,

                // ===== biomassa master & latest (untuk ringkasan di FE) =====
                'biomass_master'  => $masterBiomass ? [
                    'g_m2'       => $masterBiomass['g_m2'],
                    'volume_m3'  => $masterBiomass['volume_m3'],
                    'biomass_kg' => $masterBiomass['biomass_kg'],
                ] : null,
                'biomass_latest'  => $biomassLatest,

                'location_desc'   => $tree->location_desc,
                'status'          => $tree->status,
                'status_label'    => $tree->status_label,

                'photo_path'      => $tree->photo_path,
                'photo_url'       => $toPublicUrl($tree->photo_path),

                // ringkasan last inspection (optional, untuk header)
                'latest_log' => $latestLog ? [
                    'id'               => $latestLog->id,
                    'checked_at'       => optional($latestLog->checked_at)->toIso8601String(),
                    'officer_name'     => $latestLog->officer_name,
                    'diameter_dbh_cm'  => $latestLog->diameter_dbh_cm,
                    'height_est_m'     => $latestLog->height_est_m,
                    'tli_value'        => $latestLog->tli_value,
                    'ik_value'         => $latestLog->ik_value,
                ] : null,

                'logs' => $tree->logs->map(function ($l) use ($toPublicUrl) {
                    return [
                        'id'                 => $l->id,
                        'checked_at'         => optional($l->checked_at)->toIso8601String(),
                        'officer_name'       => $l->officer_name,
                        'diameter_dbh_cm'    => $l->diameter_dbh_cm,
                        'height_est_m'       => $l->height_est_m,
                        'health_condition'   => $l->health_condition,
                        'maintenance_action' => $l->maintenance_action,

                        // indeks kerusakan (kombinasi pertama)
                        'damage_location_code' => $l->damage_location_code,
                        'damage_type_code'     => $l->damage_type_code,
                        'severity_code'        => $l->severity_code,
                        'weight_x'             => $l->weight_x,
                        'weight_y'             => $l->weight_y,
                        'weight_z'             => $l->weight_z,
                        'ik_value'             => $l->ik_value,
                        'tli_value'            => $l->tli_value,

                        // semua kombinasi kerusakan (JSON → array oleh cast)
                        'ik_items'             => $l->ik_items,

                        // biomassa (dari rumus B = BJ · V · BEFpohon)
                        'basal_area_m2'        => $l->basal_area_m2,
                        'volume_m3'            => $l->volume_m3,
                        'biomass_kg'           => $l->biomass_kg,

                        // legacy single photo (fallback)
                        'photo_path'           => $l->photo_path,
                        'photo_url'            => $toPublicUrl($l->photo_path),

                        // ⬇️ kirim array photos agar FE bisa render >1 gambar
                        'photos' => collect($l->photos ?? [])->map(function ($p) use ($toPublicUrl) {
                            $path = $p->path ?? $p->photo_path ?? null;
                            $url  = $p->url  ?? $p->photo_url  ?? null;

                            return [
                                'id'   => $p->id ?? null,
                                'path' => $path,
                                'url'  => $url ? $url : $toPublicUrl($path),
                            ];
                        })->filter(fn($x) => $x['url'])->values(),

                        'notes'              => $l->notes,
                    ];
                }),

                // semua task di pohon ini (untuk admin)
                'tasks' => $allTasks->map(function ($t) {
                    return [
                        'id'       => $t->id,
                        'title'    => $t->title,
                        'status'   => $t->status,
                        'priority' => $t->priority,
                        'due_date' => optional($t->due_date)->format('Y-m-d'),
                        'assignees' => $t->assignees->map(function ($u) {
                            return [
                                'id'         => $u->id,
                                'name'       => $u->name,
                                'username'   => $u->username,
                                'role'       => $u->role,
                                'pivot_role' => optional($u->pivot)->role,
                            ];
                        }),
                    ];
                }),

                // task aktif (open / in_progress) di pohon ini
                'active_tasks' => $activeTasks->map(function ($t) {
                    return [
                        'id'       => $t->id,
                        'title'    => $t->title,
                        'status'   => $t->status,
                        'priority' => $t->priority,
                        'due_date' => optional($t->due_date)->format('Y-m-d'),
                    ];
                }),

                // task aktif yang ditugaskan ke user login (untuk inspector)
                'my_active_tasks' => $myActiveTasks->map(function ($t) {
                    return [
                        'id'       => $t->id,
                        'title'    => $t->title,
                        'status'   => $t->status,
                        'priority' => $t->priority,
                        'due_date' => optional($t->due_date)->format('Y-m-d'),
                    ];
                }),

                // meta permission untuk FE (tombol-tombol)
                'meta' => [
                    'can_edit'               => $isAdmin,
                    'can_log'                => $isAdmin || $isInspector,
                    'can_manage_tasks'       => $isAdmin,
                    'active_tasks_count'     => $activeTasks->count(),
                    'my_active_tasks_count'  => $myActiveTasks->count(),
                ],
            ],
        ]);
    }

    public function edit(Tree $tree)
    {
        $toPublicUrl = function (?string $path) {
            if (!$path) return null;
            $clean = ltrim(preg_replace('#^/?storage/#', '', $path), '/');
            return '/storage/' . $clean;
        };

        // 🔹 load semua logs; kita cari log "inventaris awal" (tanpa task)
        $tree->load(['logs']);

        // 🔹 siapkan kerusakan awal dari log inventaris awal (bukan log inspeksi task)
        $initialDamages = [];

        // Log inventaris awal = log pertama tree ini yang tidak terkait task (task_id NULL)
        $log = $tree->logs
            ->whereNull('task_id')
            ->sortBy(function ($l) {
                return $l->checked_at ?? $l->created_at ?? $l->id;
            })
            ->first();

        if ($log) {
            $raw = $log->ik_items;

            if (is_string($raw) && $raw !== '') {
                $decoded = json_decode($raw, true);
                $items = is_array($decoded) ? $decoded : [];
            } elseif (is_array($raw)) {
                $items = $raw;
            } else {
                $items = [];
            }

            // ambil dari ik_items (format baru, bisa multi kombinasi)
            foreach ($items as $it) {
                if (!is_array($it)) {
                    continue;
                }

                $locId  = $it['damage_location_id']   ?? null;
                $typeId = $it['damage_type_id']       ?? null;
                $sevId  = $it['severity_class_id']    ?? null;

                $locCode  = $it['damage_location_code'] ?? null;
                $typeCode = $it['damage_type_code']     ?? null;
                $sevCode  = $it['severity_code']        ?? null;

                // kalau benar-benar kosong, skip
                if (
                    $locId === null && $typeId === null && $sevId === null &&
                    $locCode === null && $typeCode === null && $sevCode === null
                ) {
                    continue;
                }

                $initialDamages[] = [
                    'location_id'        => $locId,
                    'type_id'            => $typeId,
                    'severity_id'        => $sevId,
                    'damage_location_id' => $locId,
                    'damage_type_id'     => $typeId,
                    'severity_class_id'  => $sevId,
                    'damage_location_code' => $locCode,
                    'damage_type_code'     => $typeCode,
                    'severity_code'        => $sevCode,
                ];
            }

            // fallback legacy: tidak ada ik_items tapi ada kolom utama
            if (!count($initialDamages)) {
                if (
                    $log->damage_location_code !== null ||
                    $log->damage_type_code     !== null ||
                    $log->severity_code        !== null
                ) {
                    $initialDamages[] = [
                        'location_id'           => null,
                        'type_id'               => null,
                        'severity_id'           => null,
                        'damage_location_id'    => null,
                        'damage_type_id'        => null,
                        'severity_class_id'     => null,
                        'damage_location_code'  => $log->damage_location_code,
                        'damage_type_code'      => $log->damage_type_code,
                        'severity_code'         => $log->severity_code,
                    ];
                }
            }
        }

        return Inertia::render('Trees/Edit', [
            'item' => [
                'id'              => $tree->id,
                'code'            => $tree->code,
                'rfid_tag'        => $tree->rfid_tag,
                'scientific_name' => $tree->scientific_name,
                'local_name'      => $tree->local_name,
                'family'          => $tree->family,
                'genus'           => $tree->genus,

                'site_id'         => $tree->site_id,
                'site_name'       => $tree->site_name,

                'origin'          => $tree->origin,
                'planted_at'      => optional($tree->planted_at)->format('Y-m-d'),

                'gps_lat'         => $tree->gps_lat,
                'gps_lng'         => $tree->gps_lng,
                'elevation_mdpl'  => $tree->elevation_mdpl,

                // measurements
                'diameter_dbh_cm' => $tree->diameter_dbh_cm,
                'height_est_m'    => $tree->height_est_m,

                // faktor biomassa
                'berat_jenis'     => $tree->berat_jenis,
                'bef_pohon'       => $tree->bef_pohon,
                'angka_bentuk'    => $tree->angka_bentuk,

                'location_desc'   => $tree->location_desc,
                'status'          => $tree->status,
                'status_label'    => $tree->status_label,
                'photo_path'      => $tree->photo_path,
                'photo_url'       => $toPublicUrl($tree->photo_path),

                // 🔴 meta untuk FE: koordinat default tidak boleh di-edit
                'meta' => [
                    'can_edit_coords_default' => false,
                ],
            ],

            'siteOptions' => Site::ordered()->get(['id','name']),
            // 🔹 kirim originOptions juga kalau nanti mau dipakai di edit
            'originOptions' => TreeOrigin::orderBy('name')->get([
                'id','code','name',
            ]),

            // master kerusakan untuk dropdown X/Y/Z di halaman edit
            'damageLocations' => TreeDamageLocation::orderBy('code')
                ->get(['id', 'code', 'name']),

            'damageTypes' => TreeDamageType::orderBy('code')
                ->get(['id', 'code', 'name']),

            'severityClasses' => TreeSeverityClass::orderBy('code')
                ->get(['id', 'code', 'min_percent', 'max_percent']),

            // 🔹 dikonsumsi FE untuk prefill "Kerusakan awal"
            'initialDamages' => $initialDamages,
        ]);
    }

    // public function update(Request $request, Tree $tree)
    // {
    //     // 🔴 flag dari tombol "Edit Koordinat (Urgent)" di FE
    //     $allowGpsEdit = $request->boolean('allow_gps_edit'); // hidden input / query param

    //     $data = $request->validate([
    //         'scientific_name' => ['nullable', 'string', 'max:191'],
    //         'local_name'      => ['nullable', 'string', 'max:191'],
    //         'family'          => ['nullable', 'string', 'max:191'],
    //         'genus'           => ['nullable', 'string', 'max:191'],

    //         'site_id'         => ['nullable','integer','exists:sites,id'],
    //         'site_name'       => ['nullable', 'string', 'max:191'],

    //         // master origin
    //         'origin_id'       => ['nullable','integer','exists:tree_origins,id'],
    //         'origin'          => ['nullable', 'string', 'max:191'],
    //         'planted_at'      => ['nullable', 'date'],

    //         // koordinat (tetap divalidasi kalau dikirim; tapi bisa diabaikan di bawah)
    //         'gps_lat'         => ['nullable', 'numeric', 'between:-90,90'],
    //         'gps_lng'         => ['nullable', 'numeric', 'between:-180,180'],
    //         'elevation_mdpl'  => ['nullable', 'integer', 'min:0', 'max:10000'],

    //         'location_desc'   => ['nullable', 'string'],

    //         // measurements
    //         'diameter_dbh_cm' => ['nullable', 'numeric', 'between:0,999.99'],
    //         'height_est_m'    => ['nullable', 'numeric', 'between:0,999.99'],

    //         // faktor biomassa
    //         'berat_jenis'     => ['nullable', 'numeric', 'min:0'],
    //         'bef_pohon'       => ['nullable', 'numeric', 'between:0,10'],
    //         'angka_bentuk'    => ['nullable', 'numeric', 'between:0,5'],

    //         // status dari TLI (opsional di form edit)
    //         'status'          => ['nullable', Rule::in(Tree::STATUSES)],
    //         'photo_path'      => ['nullable', 'string', 'max:191'],
    //         'photo_file'      => ['nullable', 'image', 'max:5120'],

    //         // 🔹 Foto monitoring tambahan (multi)
    //         'log_photo_files'   => ['nullable', 'array'],
    //         'log_photo_files.*' => ['nullable', 'image', 'max:5120'],

    //         // 🔹 Kerusakan awal (opsional) → kalau diisi, dibuat log awal / update log awal
    //         'ik_items'                        => ['nullable','array'],
    //         'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
    //         'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
    //         'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
    //         'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
    //         'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
    //         'ik_items.*.severity_code'        => ['nullable','string','max:4'],

    //         // 🔁 Legacy single-field X/Y/Z (kalau form edit lama)
    //         'damage_location_code'            => ['nullable','string','max:4'],
    //         'damage_type_code'                => ['nullable','string','max:4'],
    //         'severity_code'                   => ['nullable','string','max:4'],
    //     ]);

    //     // ✅ kalau pilih site_id tapi site_name kosong → isi dari master
    //     if (!empty($data['site_id']) && empty($data['site_name'])) {
    //         $site = Site::find($data['site_id']);
    //         if ($site) {
    //             $data['site_name'] = $site->name;
    //         }
    //     }

    //     // ✅ kalau pilih origin_id tapi origin kosong → isi dari master
    //     if (!empty($data['origin_id']) && empty($data['origin'])) {
    //         $origin = TreeOrigin::find($data['origin_id']);
    //         if ($origin) {
    //             $data['origin'] = $origin->name;
    //         }
    //     }

    //     if ($request->hasFile('photo_file')) {
    //         $path = $request->file('photo_file')->store('trees', 'public');
    //         $data['photo_path'] = $path; // relative
    //     }

    //     // rfid tidak diubah dari halaman edit
    //     unset($data['rfid_tag']);

    //     // 🔴 JAGA KOORDINAT: kalau tidak urgent, jangan izinkan update gps_lat/gps_lng/elevation
    //     if (!$allowGpsEdit) {
    //         unset($data['gps_lat'], $data['gps_lng'], $data['elevation_mdpl']);
    //     }

    //     // kalau status null / tidak dikirim, jangan override nilai lama
    //     if (!array_key_exists('status', $data) || $data['status'] === null) {
    //         unset($data['status']);
    //     }

    //     $tree->update($data);

    //     // 🔹 update / buat log inventaris awal (tanpa foto dulu)
    //     $inventoryLog = $this->createInitialDamageLogIfAny($tree, $request);

    //     // 🔹 kalau admin upload foto monitoring saat edit
    //     $logForPhotos = $inventoryLog;

    //     if (!$logForPhotos && $request->hasFile('log_photo_files')) {
    //         // coba pakai log inventaris awal kalau sudah ada
    //         $logForPhotos = TreeLog::where('tree_id', $tree->id)
    //             ->whereNull('task_id')
    //             ->orderBy('checked_at')
    //             ->orderBy('id')
    //             ->first();

    //         if (!$logForPhotos) {
    //             // belum pernah ada log inventaris → buat log baru
    //             $user = $request->user();
    //             $logForPhotos = TreeLog::create([
    //                 'tree_id'      => $tree->id,
    //                 'task_id'      => null,
    //                 'user_id'      => $user?->id,
    //                 'officer_name' => $user?->name,
    //                 'checked_at'   => now(),
    //             ]);
    //         }
    //     }

    //     if ($logForPhotos && $request->hasFile('log_photo_files')) {
    //         $this->attachLogPhotos($logForPhotos, $request->file('log_photo_files'));
    //     }

    //     return redirect()
    //         ->route('trees.show', $tree->id)
    //         ->with('success', 'Tree updated.');
    // }

    public function update(Request $request, Tree $tree)
    {
        // 🔴 flag dari tombol "Edit Koordinat (Urgent)" di FE
        $allowGpsEdit = $request->boolean('allow_gps_edit'); // hidden input / query param

        $data = $request->validate([
            'scientific_name' => ['nullable', 'string', 'max:191'],
            'local_name'      => ['nullable', 'string', 'max:191'],
            'family'          => ['nullable', 'string', 'max:191'],
            'genus'           => ['nullable', 'string', 'max:191'],

            'site_id'         => ['nullable','integer','exists:sites,id'],
            'site_name'       => ['nullable', 'string', 'max:191'],

            // master origin
            'origin_id'       => ['nullable','integer','exists:tree_origins,id'],
            'origin'          => ['nullable', 'string', 'max:191'],
            'planted_at'      => ['nullable', 'date'],

            // koordinat (tetap divalidasi kalau dikirim; tapi bisa diabaikan di bawah)
            'gps_lat'         => ['nullable', 'numeric', 'between:-90,90'],
            'gps_lng'         => ['nullable', 'numeric', 'between:-180,180'],

            // ✅ elevation tidak ikut "lock koordinat"
            'elevation_mdpl'  => ['nullable', 'integer', 'min:0', 'max:10000'],

            'location_desc'   => ['nullable', 'string'],

            // measurements
            'diameter_dbh_cm' => ['nullable', 'numeric', 'between:0,999.99'],
            'height_est_m'    => ['nullable', 'numeric', 'between:0,999.99'],

            // faktor biomassa
            'berat_jenis'     => ['nullable', 'numeric', 'min:0'],
            'bef_pohon'       => ['nullable', 'numeric', 'between:0,10'],
            'angka_bentuk'    => ['nullable', 'numeric', 'between:0,5'],

            // status dari TLI (opsional di form edit)
            'status'          => ['nullable', Rule::in(Tree::STATUSES)],
            'photo_path'      => ['nullable', 'string', 'max:191'],
            'photo_file'      => ['nullable', 'image', 'max:5120'],

            // 🔹 Foto monitoring tambahan (multi)
            'log_photo_files'   => ['nullable', 'array'],
            'log_photo_files.*' => ['nullable', 'image', 'max:5120'],

            // 🔹 Kerusakan awal (opsional) → kalau diisi, dibuat log awal / update log awal
            'ik_items'                        => ['nullable','array'],
            'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
            'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
            'ik_items.*.severity_code'        => ['nullable','string','max:4'],

            // 🔁 Legacy single-field X/Y/Z (kalau form edit lama)
            'damage_location_code'            => ['nullable','string','max:4'],
            'damage_type_code'                => ['nullable','string','max:4'],
            'severity_code'                   => ['nullable','string','max:4'],
        ]);

        // ✅ kalau pilih site_id tapi site_name kosong → isi dari master
        if (!empty($data['site_id']) && empty($data['site_name'])) {
            $site = Site::find($data['site_id']);
            if ($site) {
                $data['site_name'] = $site->name;
            }
        }

        // ✅ kalau pilih origin_id tapi origin kosong → isi dari master
        if (!empty($data['origin_id']) && empty($data['origin'])) {
            $origin = TreeOrigin::find($data['origin_id']);
            if ($origin) {
                $data['origin'] = $origin->name;
            }
        }

        if ($request->hasFile('photo_file')) {
            $path = $request->file('photo_file')->store('trees', 'public');
            $data['photo_path'] = $path; // relative
        }

        // rfid tidak diubah dari halaman edit
        unset($data['rfid_tag']);

        // 🔴 JAGA KOORDINAT: kalau tidak urgent, jangan izinkan update gps_lat/gps_lng
        // ✅ elevation_mdpl tidak ikut terkunci
        if (!$allowGpsEdit) {
            unset($data['gps_lat'], $data['gps_lng']);
        }

        // kalau status null / tidak dikirim, jangan override nilai lama
        if (!array_key_exists('status', $data) || $data['status'] === null) {
            unset($data['status']);
        }

        $tree->update($data);

        // 🔹 update / buat log inventaris awal (tanpa foto dulu)
        $inventoryLog = $this->createInitialDamageLogIfAny($tree, $request);

        // 🔹 kalau admin upload foto monitoring saat edit
        $logForPhotos = $inventoryLog;

        if (!$logForPhotos && $request->hasFile('log_photo_files')) {
            // coba pakai log inventaris awal kalau sudah ada
            $logForPhotos = TreeLog::where('tree_id', $tree->id)
                ->whereNull('task_id')
                ->orderBy('checked_at')
                ->orderBy('id')
                ->first();

            if (!$logForPhotos) {
                // belum pernah ada log inventaris → buat log baru
                $user = $request->user();
                $logForPhotos = TreeLog::create([
                    'tree_id'      => $tree->id,
                    'task_id'      => null,
                    'user_id'      => $user?->id,
                    'officer_name' => $user?->name,
                    'checked_at'   => now(),
                ]);
            }
        }

        if ($logForPhotos && $request->hasFile('log_photo_files')) {
            $this->attachLogPhotos($logForPhotos, $request->file('log_photo_files'));
        }

        return redirect()
            ->route('trees.show', $tree->id)
            ->with('success', 'Tree updated.');
    }

    public function destroy(Tree $tree)
    {
        $tree->delete();

        return redirect()
            ->route('trees.index')
            ->with('success', 'Tree deleted.');
    }

    /**
     * Generator kode "P-00001" gaya kamu saat ini.
     */
    private function generateNextCode(): string
    {
        $last = Tree::where('code', 'like', 'P-%')
            ->selectRaw("MAX(CAST(SUBSTRING(code, 3) AS UNSIGNED)) as maxnum")
            ->value('maxnum');

        $num = intval($last) + 1;

        return 'P-' . str_pad((string) $num, 5, '0', STR_PAD_LEFT);
    }

    /*
    |--------------------------------------------------------------------------
    | Kerusakan awal → log inventaris pertama
    |--------------------------------------------------------------------------
    */

    /**
     * Log awal / inventaris:
     * - Kalau ada ik_items → hitung IK/TLI + biomassa.
     * - Kalau tidak ada ik_items tapi ada DBH/Tinggi dan tree belum punya log,
     *   tetap buat 1 log awal (biomassa saja, IK/TLI null).
     * - 🔁 Tambahan: kalau FE lama hanya kirim damage_location_code (misal X=0),
     *   backend akan konversi ke satu kombinasi damages supaya TLI bisa dihitung.
     *
     * - PERBAIKAN:
     *   - Kalau log inventaris awal (task_id NULL) SUDAH ADA ⇒ UPDATE log itu,
     *     bukan bikin log baru (supaya edit inventaris tidak nambah baris).
     *
     * @return \App\Models\TreeLog|null
     */
    private function createInitialDamageLogIfAny(Tree $tree, Request $request): ?TreeLog
    {
        $raw = $request->input('ik_items');

        // 🔧 Normalisasi ke array damages (boleh saja kosong)
        $damages = [];
        if (is_array($raw)) {
            foreach ($raw as $set) {
                if (!is_array($set)) {
                    continue;
                }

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

                // ✅ FIX: JANGAN skip kode lokasi 0; biarkan tetap tercatat sebagai "tidak ada kerusakan"

                if (
                    $locId === null && $typeId === null && $sevId === null &&
                    $xCode === null && $yCode === null && $zCode === null
                ) {
                    continue;
                }

                $damages[] = [
                    'damage_location_id'   => $locId,
                    'damage_type_id'       => $typeId,
                    'severity_class_id'    => $sevId,
                    'damage_location_code' => $xCode,
                    'damage_type_code'     => $yCode,
                    'severity_code'        => $zCode,
                ];
            }
        }

        // 🔁 Fallback legacy:
        // Kalau tidak ada ik_items, tapi FE kirim single field damage_location_code / dst
        if (!count($damages)) {
            $xLegacy = $request->input('damage_location_code');
            $yLegacy = $request->input('damage_type_code');
            $zLegacy = $request->input('severity_code');

            $xLegacy = ($xLegacy === '' ? null : $xLegacy);
            $yLegacy = ($yLegacy === '' ? null : $yLegacy);
            $zLegacy = ($zLegacy === '' ? null : $zLegacy);

            if ($xLegacy !== null || $yLegacy !== null || $zLegacy !== null) {
                $damages[] = [
                    'damage_location_id'   => null,
                    'damage_type_id'       => null,
                    'severity_class_id'    => null,
                    'damage_location_code' => $xLegacy,
                    'damage_type_code'     => $yLegacy,
                    'severity_code'        => $zLegacy,
                ];
            }
        }

        $hasDamage      = count($damages) > 0;
        $hasMeasurement = $request->filled('diameter_dbh_cm') || $request->filled('height_est_m');

        // 🔧 Kalau tidak ada kerusakan & tidak ada DBH/Tinggi → memang tidak ada yang perlu dicatat
        if (!$hasDamage && !$hasMeasurement) {
            return null;
        }

        // base data untuk perhitungan (damages boleh kosong)
        $base = [
            'diameter_dbh_cm' => $request->input('diameter_dbh_cm'),
            'height_est_m'    => $request->input('height_est_m'),
            'damages'         => $damages,
        ];

        $metrics = $this->computeDamageMetrics($tree, $base);

        $user = $request->user();

        // 🔎 Cari log inventaris awal (log pertama tree ini dengan task_id NULL)
        $inventoryLog = TreeLog::where('tree_id', $tree->id)
            ->whereNull('task_id')
            ->orderBy('checked_at')
            ->orderBy('id')
            ->first();

        if ($inventoryLog) {
            // 🔁 UPDATE log inventaris awal (jangan ubah checked_at supaya tanggal awal tetap)
            $inventoryLog->fill([
                'user_id'            => $user?->id,
                'officer_name'       => $user?->name,
                'diameter_dbh_cm'    => $metrics['diameter_dbh_cm'] ?? null,
                'height_est_m'       => $metrics['height_est_m'] ?? null,
                'health_condition'   => $metrics['health_condition'] ?? null,
                'maintenance_action' => $metrics['maintenance_action'] ?? null,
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
            $inventoryLog->save();
            $log = $inventoryLog;
        } else {
            // ✨ Belum ada log inventaris → buat baru (kasus create pohon)
            $log = TreeLog::create([
                'tree_id'            => $tree->id,
                'task_id'            => null,
                'user_id'            => $user?->id,
                'officer_name'       => $user?->name,
                'checked_at'         => now(),
                'diameter_dbh_cm'    => $metrics['diameter_dbh_cm'] ?? null,
                'height_est_m'       => $metrics['height_est_m'] ?? null,
                'health_condition'   => $metrics['health_condition'] ?? null,
                'maintenance_action' => $metrics['maintenance_action'] ?? null,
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
        }

        // ⭐ Update status pohon berdasarkan TLI awal (termasuk jika TLI = 0 → sehat)
        if (array_key_exists('tli_value', $metrics) && $metrics['tli_value'] !== null) {
            $tree->status = $this->statusFromTli((float) $metrics['tli_value']) ?? $tree->status;
            $tree->save();
        }

        return $log;
    }

    /**
     * Copy logika perhitungan IK/TLI dari TreeLogController::enrichMetrics
     * tapi versi minimal buat kebutuhan log awal inventaris.
     */
    private function computeDamageMetrics(Tree $tree, array $base): array
    {
        $combosInput = $base['damages'] ?? null;
        $combos      = [];

        if (is_array($combosInput) && count($combosInput)) {
            foreach ($combosInput as $set) {
                if (!is_array($set)) {
                    continue;
                }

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

                // ✅ FIX: di sini juga jangan skip kode 0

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

        // Setelah filter, kalau memang tidak ada kerusakan → langsung hitung volume & biomassa saja.
        if (!count($combos)) {
            return $this->computeVolumeAndBiomass($tree, $base);
        }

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

        $base['ik_items'] = $comboResults;

        // ⭐ Deteksi kasus khusus: semua kombinasinya adalah "0 — Tidak ada kerusakan"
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

        $first = $comboResults[0] ?? null;

        $base['damage_location_code'] = $first['damage_location_code'] ?? null;
        $base['damage_type_code']     = $first['damage_type_code']     ?? null;
        $base['severity_code']        = $first['severity_code']        ?? null;
        $base['weight_x']             = $first['weight_x']             ?? null;
        $base['weight_y']             = $first['weight_y']             ?? null;
        $base['weight_z']             = $first['weight_z']             ?? null;
        $base['ik_value']             = $first['ik']                   ?? null;

        // ⭐ TLI: kalau ada IK → jumlah IK, kalau hanya X=0 → paksa 0, lainnya null
        if ($hasIk) {
            $base['tli_value'] = round($tliTotal, 3);
        } elseif ($onlyZeroNoDamage) {
            $base['tli_value'] = 0.0;
        } else {
            $base['tli_value'] = null;
        }

        return $this->computeVolumeAndBiomass($tree, $base);
    }

    /**
     * Hitung Basal Area, Volume dan Biomassa untuk log awal.
     */
    private function computeVolumeAndBiomass(Tree $tree, array $base): array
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
                $bio = $bj * $vol * $bef; // kg
            }
        }

        $base['basal_area_m2'] = $basal !== null ? round($basal, 4) : null;
        $base['volume_m3']     = $vol   !== null ? round($vol, 4)   : null;
        $base['biomass_kg']    = $bio   !== null ? round($bio, 4)   : null;

        return $base;
    }

    /**
     * Mapping TLI → status pohon (sama seperti di TreeLogController).
     */
    private function statusFromTli(?float $tli): ?string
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

    /**
     * Simpan kumpulan foto monitoring ke satu TreeLog.
     * - Disimpan ke disk 'public' folder 'tree_logs'
     * - Dibikin record di TreeLogPhoto
     * - Kalau log belum punya photo_path → pakai foto pertama sebagai cover
     */
    private function attachLogPhotos(TreeLog $log, array $files): void
    {
        $index = 0;

        foreach ($files as $file) {
            if (!$file) {
                continue;
            }

            $path = $file->store('tree_logs', 'public');

            TreeLogPhoto::create([
                'tree_log_id' => $log->id,
                'path'        => $path,
            ]);

            if ($index === 0 && !$log->photo_path) {
                $log->photo_path = $path;
            }

            $index++;
        }

        if ($log->isDirty('photo_path')) {
            $log->save();
        }
    }
}
