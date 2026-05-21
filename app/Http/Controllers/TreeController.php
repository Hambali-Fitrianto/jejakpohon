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
use App\Exports\TreesExport;
use Maatwebsite\Excel\Facades\Excel;

class TreeController extends Controller
{

    public function index(Request $request)
    {
        $q          = trim((string) $request->get('q', ''));
        $status     = $request->get('status');
        $site       = $request->get('site');        // legacy (nama site)
        $siteId     = $request->get('site_id');     // baru (pakai id site)
        $localName  = $request->get('local_name');  // filter nama lokal

        // 🔥 FILTER BARU: tanggal tanam / inventory
        $plantedFrom = $request->get('planted_from');
        $plantedTo   = $request->get('planted_to');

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

            // 🔥 FILTER TANGGAL TANAM (RANGE)
            ->when($plantedFrom, function ($qq) use ($plantedFrom) {
                $qq->whereDate('planted_at', '>=', $plantedFrom);
            })
            ->when($plantedTo, function ($qq) use ($plantedTo) {
                $qq->whereDate('planted_at', '<=', $plantedTo);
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

            // ==== ambil log terakhir ====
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

                // filter & card
                'site_id'          => $t->site_id,
                'site_name'        => $t->site_name,

                // 🔥 planted_at tetap dikirim (kalau FE mau pakai)
                'planted_at'       => $t->planted_at,

                // koordinat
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
                'q'             => $q,
                'status'        => $status,
                'site'          => $site,
                'site_id'       => $siteId,
                'local_name'    => $localName,
                'planted_from'  => $plantedFrom, // 🔥 KIRIM KE FE
                'planted_to'    => $plantedTo,   // 🔥 KIRIM KE FE
                'assigned'      => $assigned ? 1 : 0,
            ],
            'siteOptions' => Site::ordered()->get(['id', 'name']),
            'localNameOptions' => $localNameOptions,
            'sites' => Tree::select('site_name')
                ->whereNotNull('site_name')
                ->distinct()
                ->orderBy('site_name')
                ->pluck('site_name'),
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
     * Export Trees ke Excel (mengikuti filter index).
     * ADMIN / SUPERADMIN only (dikunci di route).
     */
    public function exportExcel(Request $request)
    {
        // Ambil filter yang SAMA dengan index()
        $filters = $request->only([
            'q',
            'status',
            'site',
            'site_id',
            'local_name',
            'planted_from',
            'planted_to',
            'assigned',
        ]);

        $filename = 'trees_' . now()->format('Ymd_His') . '.xlsx';

        return Excel::download(
            new TreesExport($filters),
            $filename
        );
    }

    /**
     * Restore 1 pohon dari trash (soft delete).
     */
    public function restore(Request $request, $tree)
    {
        $tree = Tree::withTrashed()->findOrFail($tree);
        $tree->restore();

        // ✅ NEW: kalau ada return_url, balik ke sana (biar restore dari page 2 tetap page 2)
        $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

        return ($returnUrl
            ? redirect()->to($returnUrl)
            : redirect()->back()
        )->with('success', 'Tree berhasil direstore.');
    }

    /**
     * Hapus permanen 1 pohon (force delete).
     * Hati-hati: data tidak bisa dikembalikan.
     */
    public function forceDelete(Request $request, $tree)
    {
        $tree = Tree::withTrashed()->findOrFail($tree);
        $tree->forceDelete();

        // ✅ NEW: kalau ada return_url, balik ke sana
        $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

        return ($returnUrl
            ? redirect()->to($returnUrl)
            : redirect()->back()
        )->with('success', 'Tree dihapus permanen.');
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

        // ✅ NEW: tangkap return_url dari list (page 2 dll)
        $returnUrl = $this->normalizeReturnUrl($request->query('return_url'));

        return Inertia::render('Trees/Create', [
            // ✅ NEW: kirim ke FE supaya tombol Batal/Kembali dan submit bisa pakai ini
            'return_url' => $returnUrl,

            'siteOptions' => Site::ordered()->get(['id','name']),
            'originOptions' => TreeOrigin::orderBy('name')->get([
                'id',
                'code',
                'name',
            ]),
            'prefill' => [
                'rfid_tag'     => $prefillRfid,
                'rfid_tag_raw' => $rfidRaw,
            ],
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
            // ✅ NEW: ambil return_url (bisa dari form)
            $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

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

                // ✅ NEW
                'return_url' => ['nullable', 'string', 'max:2000'],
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

            // ✅ NEW: redirect ke edit + bawa return_url supaya selesai edit balik page 2
            return redirect()
                ->route('trees.edit', [
                    'tree' => $tree->id,
                    'return_url' => $returnUrl ?: null,
                ])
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
            // ✅ NEW: ambil return_url
            $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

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
                'return_url'   => $returnUrl,
            ]);

            $data = $request->validate([
                'rfid_tag'        => [
                    'required', 'string', 'max:191',
                    Rule::unique('trees', 'rfid_tag')->whereNull('deleted_at'),
                ],
                'scientific_name' => ['nullable', 'string', 'max:191'],
                'local_name'      => ['nullable', 'string', 'max:191'],
                'family'          => ['nullable', 'string', 'max:191'],
                'genus'           => ['nullable', 'string', 'max:191'],

                'site_id'         => ['nullable','integer','exists:sites,id'],
                'site_name'       => ['nullable', 'string', 'max:191'],

                'origin_id'       => ['nullable','integer','exists:tree_origins,id'],
                'origin'          => ['nullable', 'string', 'max:191'],
                'planted_at'      => ['nullable', 'date'],

                'gps_lat'         => ['nullable', 'numeric', 'between:-90,90'],
                'gps_lng'         => ['nullable', 'numeric', 'between:-180,180'],
                'elevation_mdpl'  => ['nullable', 'integer', 'min:0', 'max:10000'],
                'location_desc'   => ['nullable', 'string'],

                'diameter_dbh_cm' => ['nullable', 'numeric', 'between:0,999.99'],
                'height_est_m'    => ['nullable', 'numeric', 'between:0,999.99'],

                'berat_jenis'     => ['nullable', 'numeric', 'min:0'],
                'bef_pohon'       => ['nullable', 'numeric', 'between:0,10'],
                'angka_bentuk'    => ['nullable', 'numeric', 'between:0,5'],

                'status'          => ['nullable', Rule::in(Tree::STATUSES)],
                'photo_path'      => ['nullable', 'string', 'max:191'],
                'photo_file'      => ['nullable', 'image', 'max:5120'],

                'log_photo_files'   => ['nullable', 'array'],
                'log_photo_files.*' => ['nullable', 'image', 'max:5120'],

                'ik_items'                        => ['nullable','array'],
                'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
                'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
                'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
                'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
                'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
                'ik_items.*.severity_code'        => ['nullable','string','max:4'],

                'damage_location_code'            => ['nullable','string','max:4'],
                'damage_type_code'                => ['nullable','string','max:4'],
                'severity_code'                   => ['nullable','string','max:4'],

                // ✅ tambahan: arah redirect (opsional)
                'redirect_to' => ['nullable', 'string', Rule::in(['show','edit','index'])],

                // ✅ NEW: return_url (agar balik ke page 2 / posisi list sebelumnya)
                'return_url' => ['nullable', 'string', 'max:2000'],
            ]);

            // if (!empty($data['site_id']) && empty($data['site_name'])) {
            //     $site = Site::find($data['site_id']);
            //     if ($site) {
            //         $data['site_name'] = $site->name;
            //         $logChannel->info('tree.create.autofill_site_name', $audit + [
            //             'site_id'   => $data['site_id'],
            //             'site_name' => $data['site_name'],
            //         ]);
            //     }
            // }

            // 🔥 FIX FINAL: site_id & site_name HARUS SELALU SINKRON
            if (array_key_exists('site_id', $data)) {
                if (!empty($data['site_id'])) {
                    $site = Site::find($data['site_id']);
                    $data['site_name'] = $site?->name;

                    $logChannel->info('tree.create.autofill_site_name', $audit + [
                        'site_id'   => $data['site_id'],
                        'site_name' => $data['site_name'],
                    ]);
                } else {
                    // kalau site di-clear
                    $data['site_id']   = null;
                    $data['site_name'] = null;

                    $logChannel->info('tree.create.clear_site', $audit);
                }
            }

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

            if (empty($data['status'])) {
                $data['status'] = 'sehat';
            }

            $code = $this->generateNextCode();

            // ✅ NEW: jangan ikut simpan return_url ke DB
            unset($data['return_url']);

            $tree = Tree::create($data + [
                'code'       => $code,
                'created_by' => auth()->id(),
            ]);

            $inventoryLog = $this->createInitialDamageLogIfAny($tree, $request);

            $logForPhotos = $inventoryLog;

            if (!$logForPhotos && $request->hasFile('log_photo_files')) {
                $logForPhotos = TreeLog::where('tree_id', $tree->id)
                    ->whereNull('task_id')
                    ->orderBy('checked_at')
                    ->orderBy('id')
                    ->first();

                if (!$logForPhotos) {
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
                'tree_id'    => $tree->id,
                'code'       => $tree->code,
                'rfid_tag'   => $tree->rfid_tag,
                'site_id'    => $tree->site_id,
                'status'     => $tree->status,
                'return_url' => $returnUrl,
            ]);

            // ✅ PERBAIKAN UTAMA:
            // 1) Kalau ada return_url → BALIK KE SANA (page 2 dll)
            // 2) Kalau tidak ada → pakai redirect_to lama (default show)
            return $this->redirectAfterSave($request, $tree, $returnUrl)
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

        // ✅ NEW: kirim return_url ke FE
        $returnUrl = $this->normalizeReturnUrl($request->query('return_url'));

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

        $masterBiomass = Tree::computeBiomass(
            $tree->diameter_dbh_cm !== null ? (float) $tree->diameter_dbh_cm : null,
            $tree->height_est_m    !== null ? (float) $tree->height_est_m    : null,
            $tree->berat_jenis     !== null ? (float) $tree->berat_jenis     : null,
            $tree->bef_pohon       !== null ? (float) $tree->bef_pohon       : null,
            $tree->angka_bentuk    !== null ? (float) $tree->angka_bentuk    : null,
        );

        $latestLog = $tree->logs
            ? $tree->logs->sortByDesc(function ($log) {
                return $log->checked_at ?? $log->created_at ?? $log->id;
            })->first()
            : null;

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

        $locationMap = TreeDamageLocation::pluck('name', 'code')
            ->mapWithKeys(fn ($v, $k) => [(string)$k => $v])
            ->toArray();

        $typeMap = TreeDamageType::pluck('name', 'code')
            ->mapWithKeys(fn ($v, $k) => [(string)$k => $v])
            ->toArray();

        $severityMap = TreeSeverityClass::get(['code','min_percent','max_percent'])
            ->mapWithKeys(function ($s) {
                return [
                    (string)$s->code => "{$s->min_percent}%–{$s->max_percent}%"
                ];
            })
            ->toArray();

        return Inertia::render('Trees/Show', [
            // ✅ NEW
            'return_url' => $returnUrl,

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

                'berat_jenis'     => $tree->berat_jenis,
                'bef_pohon'       => $tree->bef_pohon,
                'angka_bentuk'    => $tree->angka_bentuk,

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

                'latest_log' => $latestLog ? [
                    'id'               => $latestLog->id,
                    'checked_at'       => optional($latestLog->checked_at)->toIso8601String(),
                    'officer_name'     => $latestLog->officer_name,
                    'diameter_dbh_cm'  => $latestLog->diameter_dbh_cm,
                    'height_est_m'     => $latestLog->height_est_m,
                    'tli_value'        => $latestLog->tli_value,
                    'ik_value'         => $latestLog->ik_value,
                ] : null,

                // 'logs' => $tree->logs->map(function ($l) use ($toPublicUrl) {
                'logs' => $tree->logs->map(function ($l) use (
                        $toPublicUrl,
                        $locationMap,
                        $typeMap,
                        $severityMap
                    ) {
                    return [
                        'id'                 => $l->id,
                        'checked_at'         => optional($l->checked_at)->toIso8601String(),
                        'officer_name'       => $l->officer_name,
                        'diameter_dbh_cm'    => $l->diameter_dbh_cm,
                        'height_est_m'       => $l->height_est_m,
                        'health_condition'   => $l->health_condition,
                        'maintenance_action' => $l->maintenance_action,

                        'damage_location_code' => $l->damage_location_code,
                        'damage_type_code'     => $l->damage_type_code,
                        'severity_code'        => $l->severity_code,
                        'weight_x'             => $l->weight_x,
                        'weight_y'             => $l->weight_y,
                        'weight_z'             => $l->weight_z,
                        'ik_value'             => $l->ik_value,
                        'tli_value'            => $l->tli_value,

                        // 'ik_items'             => $l->ik_items,
                        'ik_items' => collect($l->ik_items ?? [])
                        ->map(function ($it) use ($locationMap, $typeMap, $severityMap) {

                            $x = (string)($it['damage_location_code'] ?? '');
                            $y = (string)($it['damage_type_code'] ?? '');
                            $z = (string)($it['severity_code'] ?? '');

                            // inject NAME dari master
                            $it['damage_location_name'] = $locationMap[$x] ?? null;
                            $it['damage_type_name']     = $typeMap[$y] ?? null;
                            $it['severity_name']        = $severityMap[$z] ?? null;

                            return $it;
                        })
                        ->values(),

                        'basal_area_m2'        => $l->basal_area_m2,
                        'volume_m3'            => $l->volume_m3,
                        'biomass_kg'           => $l->biomass_kg,

                        'photo_path'           => $l->photo_path,
                        'photo_url'            => $toPublicUrl($l->photo_path),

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

                'active_tasks' => $activeTasks->map(function ($t) {
                    return [
                        'id'       => $t->id,
                        'title'    => $t->title,
                        'status'   => $t->status,
                        'priority' => $t->priority,
                        'due_date' => optional($t->due_date)->format('Y-m-d'),
                    ];
                }),

                'my_active_tasks' => $myActiveTasks->map(function ($t) {
                    return [
                        'id'       => $t->id,
                        'title'    => $t->title,
                        'status'   => $t->status,
                        'priority' => $t->priority,
                        'due_date' => optional($t->due_date)->format('Y-m-d'),
                    ];
                }),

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

    public function edit(Request $request, Tree $tree)
    {
        $toPublicUrl = function (?string $path) {
            if (!$path) return null;
            $clean = ltrim(preg_replace('#^/?storage/#', '', $path), '/');
            return '/storage/' . $clean;
        };

        // ✅ NEW: kirim return_url ke FE
        $returnUrl = $this->normalizeReturnUrl($request->query('return_url'));

        $tree->load(['logs']);

        $initialDamages = [];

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
            // ✅ NEW
            'return_url' => $returnUrl,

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

                'diameter_dbh_cm' => $tree->diameter_dbh_cm,
                'height_est_m'    => $tree->height_est_m,

                'berat_jenis'     => $tree->berat_jenis,
                'bef_pohon'       => $tree->bef_pohon,
                'angka_bentuk'    => $tree->angka_bentuk,

                'location_desc'   => $tree->location_desc,
                'status'          => $tree->status,
                'status_label'    => $tree->status_label,
                'photo_path'      => $tree->photo_path,
                'photo_url'       => $toPublicUrl($tree->photo_path),

                'meta' => [
                    'can_edit_coords_default' => false,
                ],
            ],

            'siteOptions' => Site::ordered()->get(['id','name']),
            'originOptions' => TreeOrigin::orderBy('name')->get([
                'id','code','name',
            ]),
            'damageLocations' => TreeDamageLocation::orderBy('code')
                ->get(['id', 'code', 'name']),
            'damageTypes' => TreeDamageType::orderBy('code')
                ->get(['id', 'code', 'name']),
            'severityClasses' => TreeSeverityClass::orderBy('code')
                ->get(['id', 'code', 'min_percent', 'max_percent']),
            'initialDamages' => $initialDamages,
        ]);
    }

    // public function edit(Request $request, Tree $tree)
    // {
    //     $toPublicUrl = function (?string $path) {
    //         if (!$path) return null;
    //         $clean = ltrim(preg_replace('#^/?storage/#', '', $path), '/');
    //         return '/storage/' . $clean;
    //     };

    //     // ✅ NEW: kirim return_url ke FE
    //     $returnUrl = $this->normalizeReturnUrl($request->query('return_url'));

    //     $tree->load(['logs']);

    //     $initialDamages = [];

    //     $log = $tree->logs
    //         ->whereNull('task_id')
    //         ->sortBy(function ($l) {
    //             return $l->checked_at ?? $l->created_at ?? $l->id;
    //         })
    //         ->first();

    //     if ($log) {
    //         $raw = $log->ik_items;

    //         if (is_string($raw) && $raw !== '') {
    //             $decoded = json_decode($raw, true);
    //             $items = is_array($decoded) ? $decoded : [];
    //         } elseif (is_array($raw)) {
    //             $items = $raw;
    //         } else {
    //             $items = [];
    //         }

    //         foreach ($items as $it) {
    //             if (!is_array($it)) {
    //                 continue;
    //             }

    //             $locId  = $it['damage_location_id']   ?? null;
    //             $typeId = $it['damage_type_id']       ?? null;
    //             $sevId  = $it['severity_class_id']    ?? null;

    //             $locCode  = $it['damage_location_code'] ?? null;
    //             $typeCode = $it['damage_type_code']     ?? null;
    //             $sevCode  = $it['severity_code']        ?? null;

    //             if (
    //                 $locId === null && $typeId === null && $sevId === null &&
    //                 $locCode === null && $typeCode === null && $sevCode === null
    //             ) {
    //                 continue;
    //             }

    //             $initialDamages[] = [
    //                 'location_id'           => $locId,
    //                 'type_id'               => $typeId,
    //                 'severity_id'           => $sevId,

    //                 'damage_location_id'    => $locId,
    //                 'damage_type_id'        => $typeId,
    //                 'severity_class_id'     => $sevId,

    //                 'damage_location_code'  => $locCode,
    //                 'damage_type_code'      => $typeCode,
    //                 'severity_code'         => $sevCode,
    //             ];
    //         }

    //         if (!count($initialDamages)) {
    //             if (
    //                 $log->damage_location_code !== null ||
    //                 $log->damage_type_code     !== null ||
    //                 $log->severity_code        !== null
    //             ) {
    //                 $initialDamages[] = [
    //                     'location_id'           => null,
    //                     'type_id'               => null,
    //                     'severity_id'           => null,

    //                     'damage_location_id'    => null,
    //                     'damage_type_id'        => null,
    //                     'severity_class_id'     => null,

    //                     'damage_location_code'  => $log->damage_location_code,
    //                     'damage_type_code'      => $log->damage_type_code,
    //                     'severity_code'         => $log->severity_code,
    //                 ];
    //             }
    //         }
    //     }

    //     return Inertia::render('Trees/Edit', [
    //         // ✅ NEW
    //         'return_url' => $returnUrl,

    //         'item' => [
    //             'id'              => $tree->id,
    //             'code'            => $tree->code,
    //             'rfid_tag'        => $tree->rfid_tag,
    //             'scientific_name' => $tree->scientific_name,
    //             'local_name'      => $tree->local_name,
    //             'family'          => $tree->family,
    //             'genus'           => $tree->genus,

    //             'site_id'         => $tree->site_id,
    //             'site_name'       => $tree->site_name,

    //             // ✅ FIX: KIRIM origin_id juga biar dropdown edit bisa jalan
    //             'origin_id'       => $tree->origin_id,
    //             'origin'          => $tree->origin,

    //             'planted_at'      => optional($tree->planted_at)->format('Y-m-d'),

    //             'gps_lat'         => $tree->gps_lat,
    //             'gps_lng'         => $tree->gps_lng,
    //             'elevation_mdpl'  => $tree->elevation_mdpl,

    //             'diameter_dbh_cm' => $tree->diameter_dbh_cm,
    //             'height_est_m'    => $tree->height_est_m,

    //             'berat_jenis'     => $tree->berat_jenis,
    //             'bef_pohon'       => $tree->bef_pohon,
    //             'angka_bentuk'    => $tree->angka_bentuk,

    //             'location_desc'   => $tree->location_desc,
    //             'status'          => $tree->status,
    //             'status_label'    => $tree->status_label,
    //             'photo_path'      => $tree->photo_path,
    //             'photo_url'       => $toPublicUrl($tree->photo_path),

    //             'meta' => [
    //                 'can_edit_coords_default' => false,
    //                 // opsional: kalau mau FE baca return_url dari meta juga
    //                 'return_url'              => $returnUrl,
    //             ],
    //         ],

    //         'siteOptions' => Site::ordered()->get(['id','name']),
    //         'originOptions' => TreeOrigin::orderBy('name')->get([
    //             'id','code','name',
    //         ]),
    //         'damageLocations' => TreeDamageLocation::orderBy('code')
    //             ->get(['id', 'code', 'name']),
    //         'damageTypes' => TreeDamageType::orderBy('code')
    //             ->get(['id', 'code', 'name']),
    //         'severityClasses' => TreeSeverityClass::orderBy('code')
    //             ->get(['id', 'code', 'min_percent', 'max_percent']),
    //         'initialDamages' => $initialDamages,
    //     ]);
    // }

    public function update(Request $request, Tree $tree)
    {
        $allowGpsEdit = $request->boolean('allow_gps_edit');

        // ✅ NEW: ambil return_url
        $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

        $data = $request->validate([
            'scientific_name' => ['nullable', 'string', 'max:191'],
            'local_name'      => ['nullable', 'string', 'max:191'],
            'family'          => ['nullable', 'string', 'max:191'],
            'genus'           => ['nullable', 'string', 'max:191'],

            'site_id'         => ['nullable','integer','exists:sites,id'],
            'site_name'       => ['nullable', 'string', 'max:191'],

            'origin_id'       => ['nullable','integer','exists:tree_origins,id'],
            'origin'          => ['nullable', 'string', 'max:191'],
            'planted_at'      => ['nullable', 'date'],

            'gps_lat'         => ['nullable', 'numeric', 'between:-90,90'],
            'gps_lng'         => ['nullable', 'numeric', 'between:-180,180'],

            'elevation_mdpl'  => ['nullable', 'integer', 'min:0', 'max:10000'],

            'location_desc'   => ['nullable', 'string'],

            'diameter_dbh_cm' => ['nullable', 'numeric', 'between:0,999.99'],
            'height_est_m'    => ['nullable', 'numeric', 'between:0,999.99'],

            'berat_jenis'     => ['nullable', 'numeric', 'min:0'],
            'bef_pohon'       => ['nullable', 'numeric', 'between:0,10'],
            'angka_bentuk'    => ['nullable', 'numeric', 'between:0,5'],

            'status'          => ['nullable', Rule::in(Tree::STATUSES)],
            'photo_path'      => ['nullable', 'string', 'max:191'],
            'photo_file'      => ['nullable', 'image', 'max:5120'],

            'log_photo_files'   => ['nullable', 'array'],
            'log_photo_files.*' => ['nullable', 'image', 'max:5120'],

            'ik_items'                        => ['nullable','array'],
            'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
            'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
            'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
            'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
            'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
            'ik_items.*.severity_code'        => ['nullable','string','max:4'],

            'damage_location_code'            => ['nullable','string','max:4'],
            'damage_type_code'                => ['nullable','string','max:4'],
            'severity_code'                   => ['nullable','string','max:4'],

            // ✅ tambahan: arah redirect (opsional)
            'redirect_to' => ['nullable', 'string', Rule::in(['show','edit','index'])],

            // ✅ NEW
            'return_url' => ['nullable', 'string', 'max:2000'],
        ]);

        // if (!empty($data['site_id']) && empty($data['site_name'])) {
        //     $site = Site::find($data['site_id']);
        //     if ($site) {
        //         $data['site_name'] = $site->name;
        //     }
        // }
        // 🔥 FIX FINAL: site_id & site_name HARUS SELALU SINKRON
        if (array_key_exists('site_id', $data)) {
            if (!empty($data['site_id'])) {
                $site = Site::find($data['site_id']);
                $data['site_name'] = $site?->name;
            } else {
                // kalau site di-clear
                $data['site_id']   = null;
                $data['site_name'] = null;
            }
        }

        if (!empty($data['origin_id']) && empty($data['origin'])) {
            $origin = TreeOrigin::find($data['origin_id']);
            if ($origin) {
                $data['origin'] = $origin->name;
            }
        }

        if ($request->hasFile('photo_file')) {
            $path = $request->file('photo_file')->store('trees', 'public');
            $data['photo_path'] = $path;
        }

        unset($data['rfid_tag']);

        if (!$allowGpsEdit) {
            unset($data['gps_lat'], $data['gps_lng']);
        }

        if (!array_key_exists('status', $data) || $data['status'] === null) {
            unset($data['status']);
        }

        // ✅ NEW: jangan ikut simpan return_url ke DB
        unset($data['return_url']);

        $tree->update($data);

        $inventoryLog = $this->createInitialDamageLogIfAny($tree, $request);

        $logForPhotos = $inventoryLog;

        if (!$logForPhotos && $request->hasFile('log_photo_files')) {
            $logForPhotos = TreeLog::where('tree_id', $tree->id)
                ->whereNull('task_id')
                ->orderBy('checked_at')
                ->orderBy('id')
                ->first();

            if (!$logForPhotos) {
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

        // ✅ PERBAIKAN UTAMA:
        // 1) Kalau ada return_url → BALIK KE SANA (page 2 dll)
        // 2) Kalau tidak ada → pakai redirect_to lama (default show)
        return $this->redirectAfterSave($request, $tree, $returnUrl)
            ->with('success', 'Tree updated.');
    }

    // public function update(Request $request, Tree $tree)
    // {
    //     $allowGpsEdit = $request->boolean('allow_gps_edit');

    //     // ✅ NEW: ambil return_url
    //     $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

    //     $data = $request->validate([
    //         'scientific_name' => ['nullable', 'string', 'max:191'],
    //         'local_name'      => ['nullable', 'string', 'max:191'],
    //         'family'          => ['nullable', 'string', 'max:191'],
    //         'genus'           => ['nullable', 'string', 'max:191'],

    //         'site_id'         => ['nullable','integer','exists:sites,id'],
    //         'site_name'       => ['nullable', 'string', 'max:191'],

    //         'origin_id'       => ['nullable','integer','exists:tree_origins,id'],
    //         'origin'          => ['nullable', 'string', 'max:191'],
    //         'planted_at'      => ['nullable', 'date'],

    //         'gps_lat'         => ['nullable', 'numeric', 'between:-90,90'],
    //         'gps_lng'         => ['nullable', 'numeric', 'between:-180,180'],

    //         'elevation_mdpl'  => ['nullable', 'integer', 'min:0', 'max:10000'],

    //         'location_desc'   => ['nullable', 'string'],

    //         'diameter_dbh_cm' => ['nullable', 'numeric', 'between:0,999.99'],
    //         'height_est_m'    => ['nullable', 'numeric', 'between:0,999.99'],

    //         'berat_jenis'     => ['nullable', 'numeric', 'min:0'],
    //         'bef_pohon'       => ['nullable', 'numeric', 'between:0,10'],
    //         'angka_bentuk'    => ['nullable', 'numeric', 'between:0,5'],

    //         'status'          => ['nullable', Rule::in(Tree::STATUSES)],
    //         'photo_path'      => ['nullable', 'string', 'max:191'],
    //         'photo_file'      => ['nullable', 'image', 'max:5120'],

    //         'log_photo_files'   => ['nullable', 'array'],
    //         'log_photo_files.*' => ['nullable', 'image', 'max:5120'],

    //         'ik_items'                        => ['nullable','array'],
    //         'ik_items.*.damage_location_id'   => ['nullable','integer','exists:tree_damage_locations,id'],
    //         'ik_items.*.damage_type_id'       => ['nullable','integer','exists:tree_damage_types,id'],
    //         'ik_items.*.severity_class_id'    => ['nullable','integer','exists:tree_severity_classes,id'],
    //         'ik_items.*.damage_location_code' => ['nullable','string','max:4'],
    //         'ik_items.*.damage_type_code'     => ['nullable','string','max:4'],
    //         'ik_items.*.severity_code'        => ['nullable','string','max:4'],

    //         'damage_location_code'            => ['nullable','string','max:4'],
    //         'damage_type_code'                => ['nullable','string','max:4'],
    //         'severity_code'                   => ['nullable','string','max:4'],

    //         'redirect_to' => ['nullable', 'string', Rule::in(['show','edit','index'])],

    //         // ✅ NEW
    //         'return_url' => ['nullable', 'string', 'max:2000'],
    //     ]);

    //     // ✅ auto isi site_name dari master
    //     if (!empty($data['site_id'])) {
    //         $site = Site::find($data['site_id']);
    //         $data['site_name'] = $site?->name;
    //     } elseif (array_key_exists('site_id', $data) && empty($data['site_id'])) {
    //         $data['site_id'] = null;
    //         $data['site_name'] = null;
    //     }

    //     /**
    //      * ✅ FIX UTAMA ORIGIN:
    //      * - Kalau origin_id diisi => origin WAJIB ikut update (override) dari master
    //      * - Kalau origin_id kosong => origin jadi null
    //      */
    //     if (!empty($data['origin_id'])) {
    //         $origin = TreeOrigin::find($data['origin_id']);
    //         $data['origin'] = $origin?->name; // override selalu
    //     } elseif (array_key_exists('origin_id', $data) && empty($data['origin_id'])) {
    //         $data['origin_id'] = null;
    //         $data['origin'] = null;
    //     }

    //     if ($request->hasFile('photo_file')) {
    //         $path = $request->file('photo_file')->store('trees', 'public');
    //         $data['photo_path'] = $path;
    //     }

    //     unset($data['rfid_tag']);

    //     if (!$allowGpsEdit) {
    //         unset($data['gps_lat'], $data['gps_lng']);
    //     }

    //     if (!array_key_exists('status', $data) || $data['status'] === null) {
    //         unset($data['status']);
    //     }

    //     // ✅ NEW: jangan ikut simpan return_url ke DB
    //     unset($data['return_url']);

    //     $tree->update($data);

    //     $inventoryLog = $this->createInitialDamageLogIfAny($tree, $request);

    //     $logForPhotos = $inventoryLog;

    //     if (!$logForPhotos && $request->hasFile('log_photo_files')) {
    //         $logForPhotos = TreeLog::where('tree_id', $tree->id)
    //             ->whereNull('task_id')
    //             ->orderBy('checked_at')
    //             ->orderBy('id')
    //             ->first();

    //         if (!$logForPhotos) {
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

    //     return $this->redirectAfterSave($request, $tree, $returnUrl)
    //         ->with('success', 'Tree updated.');
    // }

    public function destroy(Request $request, Tree $tree)
    {
        $tree->delete();

        // ✅ NEW: kalau delete dilakukan dari list page 2, balik ke return_url
        $returnUrl = $this->normalizeReturnUrl($request->input('return_url') ?? $request->query('return_url'));

        return ($returnUrl
            ? redirect()->to($returnUrl)
            : redirect()->route('trees.index')
        )->with('success', 'Tree deleted.');
    }

    /**
     * ✅ Helper redirect agar:
     * - PRIORITAS: return_url (balik ke page 2 / list semula)
     * - fallback: redirect_to (lama)
     */
    private function redirectAfterSave(Request $request, Tree $tree, ?string $returnUrl = null)
    {
        // ✅ 1) prioritas return_url
        if ($returnUrl) {
            return redirect()->to($returnUrl);
        }

        // ✅ 2) fallback lama: redirect_to
        $to = (string) $request->input('redirect_to', 'show');

        if ($to === 'index') {
            return redirect()->route('trees.index');
        }

        if ($to === 'edit') {
            return redirect()->route('trees.edit', $tree->id);
        }

        return redirect()->route('trees.show', $tree->id);
    }

    /**
     * ✅ NEW: normalisasi return_url biar aman & nggak aneh-aneh.
     * - Terima absolute URL (https://domain/trees?page=2...) atau relative (/trees?page=2...)
     * - Tolak URL kosong / bukan http(s) kalau absolute
     */
    private function normalizeReturnUrl($url): ?string
    {
        if ($url === null) return null;

        $url = trim((string) $url);
        if ($url === '') return null;

        // allow relative URL
        if (str_starts_with($url, '/')) {
            return $url;
        }

        // allow absolute http/https
        if (preg_match('#^https?://#i', $url)) {
            return $url;
        }

        // selain itu, anggap tidak aman
        return null;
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

    // ============================
    // LOGIC perhitungan kamu: TETAP
    // ============================

    private function createInitialDamageLogIfAny(Tree $tree, Request $request): ?TreeLog
    {
        $raw = $request->input('ik_items');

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

        if (!$hasDamage && !$hasMeasurement) {
            return null;
        }

        $base = [
            'diameter_dbh_cm' => $request->input('diameter_dbh_cm'),
            'height_est_m'    => $request->input('height_est_m'),
            'damages'         => $damages,
        ];

        $metrics = $this->computeDamageMetrics($tree, $base);

        $user = $request->user();

        $inventoryLog = TreeLog::where('tree_id', $tree->id)
            ->whereNull('task_id')
            ->orderBy('checked_at')
            ->orderBy('id')
            ->first();

        if ($inventoryLog) {
            $inventoryLog->fill([
                'user_id'              => $user?->id,
                'officer_name'         => $user?->name,
                'diameter_dbh_cm'      => $metrics['diameter_dbh_cm'] ?? null,
                'height_est_m'         => $metrics['height_est_m'] ?? null,
                'health_condition'     => $metrics['health_condition'] ?? null,
                'maintenance_action'   => $metrics['maintenance_action'] ?? null,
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
            $log = TreeLog::create([
                'tree_id'              => $tree->id,
                'task_id'              => null,
                'user_id'              => $user?->id,
                'officer_name'         => $user?->name,
                'checked_at'           => now(),
                'diameter_dbh_cm'      => $metrics['diameter_dbh_cm'] ?? null,
                'height_est_m'         => $metrics['height_est_m'] ?? null,
                'health_condition'     => $metrics['health_condition'] ?? null,
                'maintenance_action'   => $metrics['maintenance_action'] ?? null,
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

        if (array_key_exists('tli_value', $metrics) && $metrics['tli_value'] !== null) {
            $tree->status = $this->statusFromTli((float) $metrics['tli_value']) ?? $tree->status;
            $tree->save();
        }

        return $log;
    }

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

        if ($hasIk) {
            $base['tli_value'] = round($tliTotal, 3);
        } elseif ($onlyZeroNoDamage) {
            $base['tli_value'] = 0.0;
        } else {
            $base['tli_value'] = null;
        }

        return $this->computeVolumeAndBiomass($tree, $base);
    }

    private function computeVolumeAndBiomass(Tree $tree, array $base): array
    {
        $dbh = $base['diameter_dbh_cm'] ?? $tree->diameter_dbh_cm;
        $h   = $base['height_est_m']    ?? $tree->height_est_m;

        $basal = null;
        $vol   = null;
        $bio   = null;

        if ($dbh !== null && $h !== null) {
            $dbh = (float) $dbh;
            $h   = (float) $h;

            $d_m   = $dbh / 100.0;
            $basal = (pi() * $d_m * $d_m) / 4.0;

            $f = $tree->angka_bentuk !== null ? (float) $tree->angka_bentuk : null;

            if ($f !== null) {
                $vol = $f * $basal * $h;
            }

            $bj  = $tree->berat_jenis !== null ? (float) $tree->berat_jenis : null;
            $bef = $tree->bef_pohon   !== null ? (float) $tree->bef_pohon   : null;

            if ($bj !== null && $bef !== null && $vol !== null) {
                $bio = $bj * $vol * $bef;
            }
        }

        $base['basal_area_m2'] = $basal !== null ? round($basal, 4) : null;
        $base['volume_m3']     = $vol   !== null ? round($vol, 4)   : null;
        $base['biomass_kg']    = $bio   !== null ? round($bio, 4)   : null;

        return $base;
    }

    private function statusFromTli(?float $tli): ?string
    {
        if ($tli === null) {
            return null;
        }

        if ($tli < 5) {
            return 'sehat';
        }
        if ($tli < 10) {
            return 'kerusakan_ringan';
        }
        if ($tli < 15) {
            return 'kerusakan_sedang';
        }

        return 'kerusakan_berat';
    }

    private function attachLogPhotos(TreeLog $log, array $files): void
    {
        // Hapus semua foto lama terkait dengan TreeLog ini
        TreeLogPhoto::where('tree_log_id', $log->id)->delete();

        // Reset photo_path di log
        $log->photo_path = null;
        $log->save();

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

            if ($index === 0) {
                $log->photo_path = $path;
            }

            $index++;
        }

        if ($log->isDirty('photo_path')) {
            $log->save();
        }
    }

    /**
     * ✅ FUNGSI BARU: Update RFID saja secara darurat (Urgent)
     * Digunakan oleh halaman ScanDecision untuk mengganti tag fisik yang rusak/hilang.
     */
    public function updateRfidUrgent(Request $request, Tree $tree)
    {
        // 1. Validasi: RFID baru wajib ada dan tidak boleh duplikat (unik)
        $data = $request->validate([
            'rfid_tag' => [
                'required', 
                'string', 
                'max:191',
                Rule::unique('trees', 'rfid_tag')->ignore($tree->id)->whereNull('deleted_at'),
            ],
        ]);

        $oldTag = $tree->rfid_tag;
        
        // 2. Normalisasi UID sebelum simpan (memakai fungsi static dari model)
        $normUid = Tree::normalizeUid($data['rfid_tag']);
        
        // 3. Update data RFID di database
        $tree->update(['rfid_tag' => $normUid]);

        // 4. Catat ke log audit agar ketahuan siapa yang mengganti tag fisiknya
        Log::channel('createtree')->info('tree.rfid_urgent_replaced', [
            'tree_id' => $tree->id,
            'code'    => $tree->code,
            'from'    => $oldTag,
            'to'      => $normUid,
            'actor'   => auth()->user()->name
        ]);

        // 5. Redirect ke halaman detail pohon tersebut dengan pesan sukses
        return redirect()->route('trees.show', $tree->id)
            ->with('success', "Tag RFID untuk pohon {$tree->code} berhasil diperbarui.");
    }
}
