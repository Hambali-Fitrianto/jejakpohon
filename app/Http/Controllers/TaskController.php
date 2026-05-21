<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Carbon\Carbon; // 🔸 untuk bantu hitung selisih hari
use App\Models\Task;
use App\Models\Tree;
use App\Models\User;
use App\Models\TreeLog;
use App\Models\TaskComment;
use App\Models\TreeDamageLocation;
use App\Models\TreeDamageType;
use App\Models\TreeSeverityClass;

class TaskController extends Controller
{
    // public function index(Request $request)
    // {
    //     $user     = auth()->user();
    //     $q        = trim((string) $request->get('q', ''));
    //     $type     = (string) $request->get('type', '');
    //     $status   = (string) $request->get('status', '');
    //     $priority = (string) $request->get('priority', '');
    //     $dueFrom  = $request->get('due_from');
    //     $dueTo    = $request->get('due_to');

    //     $query = Task::query();

    //     // Non-admin: hanya task yang ditugaskan ke dirinya. Admin: semua.
    //     if (!$user->isAdmin()) {
    //         $query->whereHas('assignees', function ($q2) use ($user) {
    //             $q2->where('users.id', $user->id);
    //         });
    //     }

    //     // Eager-load tree dengan info lokasi & koordinat
    //     $query->with([
    //         'tree:id,code,local_name,scientific_name,site_name,gps_lat,gps_lng,location_desc',
    //         'assignees:id,name,username',
    //     ]);

    //     // Pencarian fuzzy per-kata (title/description/tree/assignee)
    //     if ($q !== '') {
    //         $terms = preg_split('/\s+/', $q, -1, PREG_SPLIT_NO_EMPTY);

    //         $query->where(function ($wrap) use ($terms) {
    //             foreach ($terms as $term) {
    //                 $like = '%' . $term . '%';

    //                 $wrap->where(function ($qq) use ($like) {
    //                     $qq->where('title', 'like', $like)
    //                         ->orWhere('description', 'like', $like)
    //                         ->orWhereHas('tree', function ($tq) use ($like) {
    //                             $tq->where('code', 'like', $like)
    //                                 ->orWhere('local_name', 'like', $like)
    //                                 ->orWhere('scientific_name', 'like', $like)
    //                                 ->orWhere('site_name', 'like', $like);
    //                         })
    //                         ->orWhereHas('assignees', function ($aq) use ($like) {
    //                             $aq->where('name', 'like', $like)
    //                                 ->orWhere('username', 'like', $like);
    //                         });
    //                 });
    //             }
    //         });
    //     }

    //     if ($type !== '')     $query->where('type', $type);
    //     if ($status !== '')   $query->where('status', $status);
    //     if ($priority !== '') $query->where('priority', $priority);
    //     if ($dueFrom)         $query->whereDate('due_date', '>=', $dueFrom);
    //     if ($dueTo)           $query->whereDate('due_date', '<=', $dueTo);

    //     // Nulls last untuk semua DB umum
    //     $query->orderByRaw('due_date IS NULL, due_date asc');

    //     $rows = $query->paginate(12)->withQueryString();

    //     // Bentuk payload untuk frontend + info warning due date
    //     $rows->getCollection()->transform(function (Task $t) {
    //         // hitung status kedekatan due date
    //         [$dueStatus, $dueDaysDiff] = $this->computeDueMeta($t->due_date, $t->status);

    //         $dueWarning = null;
    //         if ($dueStatus === 'overdue') {
    //             $days = abs($dueDaysDiff);
    //             $dueWarning = "Sudah lewat {$days} hari dari due date.";
    //         } elseif ($dueStatus === 'today') {
    //             $dueWarning = 'Jatuh tempo HARI INI.';
    //         } elseif ($dueStatus === 'near') {
    //             $dueWarning = "Akan jatuh tempo dalam {$dueDaysDiff} hari.";
    //         }

    //         return [
    //             'id'       => $t->id,
    //             'id4'      => $t->id4,   // 4 digit untuk display
    //             'title'    => $t->title,
    //             'type'     => $t->type,
    //             'priority' => $t->priority,
    //             'status'   => $t->status,
    //             'due_date' => optional($t->due_date)->format('Y-m-d'),

    //             // 🔸 Info kedekatan due date untuk list
    //             'due_status'      => $dueStatus,    // overdue / today / near / null
    //             'due_days_diff'   => $dueDaysDiff,  // negatif = lewat
    //             'due_warning'     => $dueWarning,   // teks pendek untuk badge/tooltip
    //             'has_due_warning' => $dueStatus !== null,

    //             'tree_label' => $t->tree
    //                 ? ($t->tree->code . ' — ' . ($t->tree->local_name ?: ($t->tree->scientific_name ?: 'Tree')))
    //                 : '-',

    //             'tree' => $t->tree ? [
    //                 'id'              => $t->tree->id,
    //                 'code'            => $t->tree->code,
    //                 'local_name'      => $t->tree->local_name,
    //                 'scientific_name' => $t->tree->scientific_name,
    //                 'site_name'       => $t->tree->site_name,
    //                 'gps_lat'         => $t->tree->gps_lat,
    //                 'gps_lng'         => $t->tree->gps_lng,
    //                 'location_desc'   => $t->tree->location_desc,
    //             ] : null,

    //             'assignees_names' => $t->assignees->pluck('name')->values(),
    //         ];
    //     });

    //     return Inertia::render('Tasks/Index', [
    //         'rows'    => $rows,
    //         'filters' => compact('q', 'type', 'status', 'priority', 'dueFrom', 'dueTo'),
    //         'isAdmin' => $user->isAdmin(),
    //     ]);
    // }
    // public function index(Request $request)
    // {
    //     $user     = auth()->user();
    //     $q        = trim((string) $request->get('q', ''));
    //     $type     = (string) $request->get('type', '');
    //     $status   = (string) $request->get('status', '');
    //     $priority = (string) $request->get('priority', '');
    //     $dueFrom  = $request->get('due_from');
    //     $dueTo    = $request->get('due_to');

    //     $query = Task::query();

    //     // Non-admin logic
    //     if (!$user->isAdmin()) {
    //         $query->whereHas('assignees', function ($q2) use ($user) {
    //             $q2->where('users.id', $user->id);
    //         });
    //     }

    //     // Eager loading
    //     $query->with([
    //         'tree:id,code,local_name,scientific_name,site_name,gps_lat,gps_lng,location_desc',
    //         'assignees:id,name,username',
    //     ]);

    //     // Filter pencarian q, type, status, dll (Kode kamu tetap sama)
    //     if ($q !== '') {
    //         $terms = preg_split('/\s+/', $q, -1, PREG_SPLIT_NO_EMPTY);
    //         $query->where(function ($wrap) use ($terms) {
    //             foreach ($terms as $term) {
    //                 $like = '%' . $term . '%';
    //                 $wrap->where(function ($qq) use ($like) {
    //                     $qq->where('title', 'like', $like)
    //                         ->orWhere('description', 'like', $like)
    //                         ->orWhereHas('tree', function ($tq) use ($like) {
    //                             $tq->where('code', 'like', $like)
    //                                 ->orWhere('local_name', 'like', $like)
    //                                 ->orWhere('scientific_name', 'like', $like)
    //                                 ->orWhere('site_name', 'like', $like);
    //                         })
    //                         ->orWhereHas('assignees', function ($aq) use ($like) {
    //                             $aq->where('name', 'like', $like)
    //                                 ->orWhere('username', 'like', $like);
    //                         });
    //                 });
    //             }
    //         });
    //     }

    //     if ($type !== '')     $query->where('type', $type);
    //     if ($status !== '')   $query->where('status', $status);
    //     if ($priority !== '') $query->where('priority', $priority);
    //     if ($dueFrom)         $query->whereDate('due_date', '>=', $dueFrom);
    //     if ($dueTo)           $query->whereDate('due_date', '<=', $dueTo);

    //     // --- KODE BARU DISINI: HITUNG TOTAL KESELURUHAN SEBELUM PAGINASI ---
    //     // Kita clone query agar filter pencarian di atas tetap ikut terhitung tapi tidak terpengaruh limit paginasi
    //     $allTotals = (clone $query)->groupBy('status')
    //         ->selectRaw('status, count(*) as count')
    //         ->pluck('count', 'status')
    //         ->toArray();

    //     // Gabungkan dengan nilai default agar semua status ada angkanya (biar tidak error di React)
    //     $allTotals = array_merge([
    //         'open' => 0,
    //         'in_progress' => 0,
    //         'waiting_review' => 0,
    //         'done' => 0,
    //         'canceled' => 0,
    //     ], $allTotals);
    //     // -----------------------------------------------------------------

    //     // Lanjut ke paginasi seperti biasa
    //     $query->orderByRaw('due_date IS NULL, due_date asc');
    //     $rows = $query->paginate(12)->withQueryString();

    //     // Transform collection (Kode kamu tetap sama)
    //     $rows->getCollection()->transform(function (Task $t) {
    //         [$dueStatus, $dueDaysDiff] = $this->computeDueMeta($t->due_date, $t->status);
    //         $dueWarning = null;
    //         if ($dueStatus === 'overdue') {
    //             $days = abs($dueDaysDiff);
    //             $dueWarning = "Sudah lewat {$days} hari dari due date.";
    //         } elseif ($dueStatus === 'today') {
    //             $dueWarning = 'Jatuh tempo HARI INI.';
    //         } elseif ($dueStatus === 'near') {
    //             $dueWarning = "Akan jatuh tempo dalam {$dueDaysDiff} hari.";
    //         }

    //         return [
    //             'id'       => $t->id,
    //             'id4'      => $t->id4,
    //             'title'    => $t->title,
    //             'type'     => $t->type,
    //             'priority' => $t->priority,
    //             'status'   => $t->status,
    //             'due_date' => optional($t->due_date)->format('Y-m-d'),
    //             'due_status'      => $dueStatus,
    //             'due_days_diff'   => $dueDaysDiff,
    //             'due_warning'     => $dueWarning,
    //             'has_due_warning' => $dueStatus !== null,
    //             'tree_label' => $t->tree ? ($t->tree->code . ' — ' . ($t->tree->local_name ?: 'Tree')) : '-',
    //             'tree' => $t->tree,
    //             'assignees_names' => $t->assignees->pluck('name')->values(),
    //         ];
    //     });

    //     return Inertia::render('Tasks/Index', [
    //         'rows'    => $rows,
    //         'all_totals' => $allTotals, // --- KIRIM DATA TOTAL DISINI ---
    //         'filters' => compact('q', 'type', 'status', 'priority', 'dueFrom', 'dueTo'),
    //         'isAdmin' => $user->isAdmin(),
    //     ]);
    // }
    public function index(Request $request)
    {
        $user     = auth()->user();
        $q        = trim((string) $request->get('q', ''));
        $type     = (string) $request->get('type', '');
        $status   = (string) $request->get('status', ''); // filter status dari UI
        $priority = (string) $request->get('priority', '');
        $dueFrom  = $request->get('due_from');
        $dueTo    = $request->get('due_to');
        
        // Ambil nomor halaman saat ini (default ke 1)
        $page = (int) $request->get('page', 1);
        $perPage = 10; // Mau tampil berapa per kolom per halaman? Contoh: 10

        // 1. Buat Base Query (Tanpa Paginasi)
        $baseQuery = Task::query();

        if (!$user->isAdmin()) {
            $baseQuery->whereHas('assignees', function ($q2) use ($user) {
                $q2->where('users.id', $user->id);
            });
        }

        $baseQuery->with([
            'tree:id,code,local_name,scientific_name,site_name,gps_lat,gps_lng,location_desc',
            'assignees:id,name,username',
        ]);

        // Apply Filter (Search, Type, Priority, Date)
        if ($q !== '') {
            $terms = preg_split('/\s+/', $q, -1, PREG_SPLIT_NO_EMPTY);
            $baseQuery->where(function ($wrap) use ($terms) {
                foreach ($terms as $term) {
                    $like = '%' . $term . '%';
                    $wrap->where(function ($qq) use ($like) {
                        $qq->where('title', 'like', $like)
                            ->orWhere('description', 'like', $like)
                            ->orWhereHas('tree', function ($tq) use ($like) {
                                $tq->where('code', 'like', $like)
                                    ->orWhere('local_name', 'like', $like);
                            });
                    });
                }
            });
        }
        if ($type !== '')     $baseQuery->where('type', $type);
        if ($priority !== '') $baseQuery->where('priority', $priority);
        if ($dueFrom)         $baseQuery->whereDate('due_date', '>=', $dueFrom);
        if ($dueTo)           $baseQuery->whereDate('due_date', '<=', $dueTo);

        // 2. Hitung All Totals (Untuk Badge di Header)
        $allTotals = (clone $baseQuery)->groupBy('status')
            ->selectRaw('status, count(*) as count')
            ->pluck('count', 'status')
            ->toArray();

        $allTotals = array_merge([
            'open' => 0, 'in_progress' => 0, 'waiting_review' => 0, 'done' => 0, 'canceled' => 0,
        ], $allTotals);

        // 3. AMBIL DATA PER STATUS (Paginasi per Kolom)
        // Ini kuncinya: Setiap status melakukan skip & take sendiri
        $statusOrders = ['open', 'in_progress', 'waiting_review', 'done', 'canceled'];
        $pagedData = [];
        $maxCount = 0;

        foreach ($statusOrders as $s) {
            $statusQuery = (clone $baseQuery)->where('status', $s);
            
            // Simpan total data per status untuk menghitung total page nantinya
            $count = $statusQuery->count();
            if ($count > $maxCount) $maxCount = $count;

            $tasks = $statusQuery->orderByRaw('due_date IS NULL, due_date asc')
                ->skip(($page - 1) * $perPage)
                ->take($perPage)
                ->get()
                ->map(function ($t) {
                    [$dueStatus, $dueDaysDiff] = $this->computeDueMeta($t->due_date, $t->status);
                    return [
                        'id'              => $t->id,
                        'id4'             => $t->id4,
                        'title'           => $t->title,
                        'type'            => $t->type,
                        'priority'        => $t->priority,
                        'status'          => $t->status,
                        'due_date'        => optional($t->due_date)->format('Y-m-d'),
                        'due_status'      => $dueStatus,
                        'due_warning'     => $dueStatus ? "Sudah lewat " . abs($dueDaysDiff) . " hari" : null,
                        'has_due_warning' => $dueStatus !== null,
                        'tree_label'      => $t->tree ? ($t->tree->code . ' — ' . $t->tree->local_name) : '-',
                        'tree'            => $t->tree,
                        'assignees_names' => $t->assignees->pluck('name')->values(),
                    ];
                });
            
            $pagedData = array_merge($pagedData, $tasks->toArray());
        }

        // 4. Rakit Meta Paginasi Manual
        $lastPage = (int) ceil($maxCount / $perPage);
        $paginationMeta = [
            'current_page' => $page,
            'last_page'    => $lastPage ?: 1,
            'per_page'     => $perPage,
            'total'        => $maxCount,
            'links' => $this->generateManualLinks($page, $lastPage, $request),
        ];

        return Inertia::render('Tasks/Index', [
            'rows' => [
                'data' => $pagedData,
                'meta' => $paginationMeta,
                'links' => $paginationMeta['links'], // Agar component pagination lama tidak rusak
            ],
            'all_totals' => $allTotals,
            'filters' => compact('q', 'type', 'status', 'priority', 'dueFrom', 'dueTo'),
            'isAdmin' => $user->isAdmin(),
        ]);
    }

    /**
     * Helper untuk membuat link paginasi manual agar URL tidak menumpuk
     */
    private function generateManualLinks($current, $last, $request)
    {
        $links = [];
        
        // Ambil semua parameter filter yang sedang aktif (q, type, priority, dll) kecuali 'page'
        $queryParams = $request->except('page');
        
        // Alamat dasar saat ini tanpa query string
        $baseUrl = $request->url();

        // Fungsi bantu untuk merakit URL bersih
        $makeUrl = function($pageNum) use ($baseUrl, $queryParams) {
            // Gabungkan filter lama dengan page baru
            $params = array_merge($queryParams, ['page' => $pageNum]);
            return $baseUrl . '?' . http_build_query($params);
        };

        // 1. Link Previous
        $links[] = [
            'url'    => $current > 1 ? $makeUrl($current - 1) : null,
            'label'  => '&laquo; Previous',
            'active' => false
        ];
        
        // 2. Link Angka Halaman
        for ($i = 1; $i <= $last; $i++) {
            $links[] = [
                'url'    => $makeUrl($i),
                'label'  => (string)$i,
                'active' => $i === (int)$current
            ];
        }

        // 3. Link Next
        $links[] = [
            'url'    => $current < $last ? $makeUrl($current + 1) : null,
            'label'  => 'Next &raquo;',
            'active' => false
        ];
        
        return $links;
    }

    public function create(Request $request)
    {
        $treeId = $request->get('tree_id');

        $trees = Tree::orderBy('code')
            ->get(['id', 'code', 'local_name', 'scientific_name'])
            ->map(fn($t) => [
                'id'              => $t->id,
                'code'            => $t->code,
                'local_name'      => $t->local_name,
                'scientific_name' => $t->scientific_name,
            ]);

        return Inertia::render('Tasks/Create', [
            'trees'      => $trees,
            'inspectors' => User::inspectors()->orderBy('name')->get(['id', 'name', 'username', 'email']),
            'prefill'    => $treeId
                ? (Tree::find($treeId)?->only(['id', 'code', 'local_name']) ?? null)
                : null,
        ]);
    }

    public function store(Request $request)
    {
        // Validasi dinamis: reactive vs scheduled
        $baseRules = [
            'tree_id'        => ['required', 'integer', 'exists:trees,id'],
            'type'           => ['required', Rule::in(['scheduled', 'reactive'])],
            'title'          => ['required', 'string', 'max:191'],
            'priority'       => ['required', Rule::in(['low', 'medium', 'high', 'urgent'])],
            // status awal (belum pakai waiting_review di pembuatan)
            'status'         => ['required', Rule::in(['open', 'in_progress', 'done', 'canceled'])],
            'description'    => ['required', 'string'],
            'notes'          => ['nullable', 'string'],
            'assignee_ids'   => ['required', 'array', 'min:1'],
            'assignee_ids.*' => ['integer', 'exists:users,id'],
        ];

        $reactiveRules = [
            'start_date'          => ['nullable', 'date'],
            'due_date'            => ['required', 'date'],
            'schedule_frequency'  => ['nullable'],
            'schedule_start_date' => ['nullable'],
            'schedule_until'      => ['nullable'],
        ];

        $scheduledRules = [
            'start_date'          => ['nullable'],
            'due_date'            => ['nullable'],
            'schedule_frequency'  => ['required', Rule::in(['daily', 'weekly', 'monthly', 'quarterly', 'semiannual', 'yearly'])],
            'schedule_start_date' => ['required', 'date'],
            'schedule_until'      => ['nullable', 'date', 'after_or_equal:schedule_start_date'],
        ];

        $rules = $request->input('type') === 'scheduled'
            ? array_merge($baseRules, $scheduledRules)
            : array_merge($baseRules, $reactiveRules);

        $data = $request->validate($rules);

        $task = DB::transaction(function () use ($data) {
            $payload = [
                'tree_id'     => $data['tree_id'],
                'type'        => $data['type'],
                'title'       => $data['title'],
                'priority'    => $data['priority'],
                'status'      => $data['status'],
                'description' => $data['description'],
                'notes'       => $data['notes'] ?? null,
                'created_by'  => auth()->id(),
                'updated_by'  => auth()->id(),
            ];

            if ($data['type'] === 'reactive') {
                $payload['start_date']          = $data['start_date'] ?? null;
                $payload['due_date']            = $data['due_date'] ?? null;
                $payload['schedule_frequency']  = null;
                $payload['schedule_start_date'] = null;
                $payload['schedule_until']      = null;
            } else {
                $payload['schedule_frequency']  = $data['schedule_frequency'];
                $payload['schedule_start_date'] = $data['schedule_start_date'];
                $payload['schedule_until']      = $data['schedule_until'] ?? null;
                $payload['start_date']          = null;
                $payload['due_date']            = null;
            }

            // handle completed_at untuk status awal
            $payload['completed_at'] = $payload['status'] === 'done'
                ? now()
                : null;

            $task = Task::create($payload);

            // Attach assignees
            $attach = [];
            foreach (array_unique($data['assignee_ids']) as $uid) {
                $attach[(int) $uid] = ['role' => 'member', 'assigned_at' => now()];
            }
            $task->assignees()->attach($attach);

            return $task;
        });

        // 🔔 Kirim email ke semua assignee (task baru)
        $this->notifyTaskAssigned($task, $data['assignee_ids'], 'created');

        return redirect()
            ->route('tasks.show', $task->id)
            ->with('success', 'Task created.');
    }

    public function show(Task $task)
    {
        $this->authorizeView($task);

        $user = auth()->user();

        // Tambah gps_lat, gps_lng, location_desc di eager-load tree
        $task->load([
            'tree:id,code,local_name,scientific_name,site_name,diameter_dbh_cm,height_est_m,gps_lat,gps_lng,location_desc',
            'assignees:id,name,username',
            'creator:id,name',
            'updater:id,name',
            'comments' => function ($q) {
                $q->latest('created_at');
            },
            'comments.user:id,name,username',
        ]);

        // Hitung meta kedekatan due date untuk detail
        [$dueStatus, $dueDaysDiff] = $this->computeDueMeta($task->due_date, $task->status);

        $dueWarning = null;
        if ($dueStatus === 'overdue') {
            $days = abs($dueDaysDiff);
            $dueWarning = "Task ini sudah melewati due date sebanyak {$days} hari.";
        } elseif ($dueStatus === 'today') {
            $dueWarning = 'Task ini jatuh tempo HARI INI. Segera selesaikan.';
        } elseif ($dueStatus === 'near') {
            $dueWarning = "Task ini akan jatuh tempo dalam {$dueDaysDiff} hari. Mohon diprioritaskan.";
        }

        /**
         * Mapper standar TreeLog → array untuk frontend.
         * Dipakai untuk:
         *  - log milik task ini
         *  - log awal pohon (inventaris admin) yang dipin di atas.
         */
        $mapLog = function (TreeLog $l, string $source = 'task_log', bool $isInitial = false) {
            $photos = $l->photos->map(function ($p) {
                return [
                    'id'   => $p->id,
                    'path' => $p->path,
                    'url'  => $p->url, // accessor di model TreeLogPhoto
                ];
            })->values();

            return [
                'id'                 => $l->id,
                'checked_at'         => optional($l->checked_at)->toIso8601String(),
                'officer_name'       => $l->officer_name,
                'diameter_dbh_cm'    => $l->diameter_dbh_cm,
                'height_est_m'       => $l->height_est_m,
                'health_condition'   => $l->health_condition,
                'maintenance_action' => $l->maintenance_action,
                'notes'              => $l->notes,

                // foto utama + galeri
                'photo_path'         => $l->photo_path,
                'photo_url'          => $l->photo_url,
                'photos'             => $photos,

                // IK & TLI + kode X/Y/Z (kombinasi pertama)
                'ik_value'             => $l->ik_value,
                'tli_value'            => $l->tli_value,
                'damage_location_code' => $l->damage_location_code,
                'damage_type_code'     => $l->damage_type_code,
                'severity_code'        => $l->severity_code,
                'weight_x'             => $l->weight_x,
                'weight_y'             => $l->weight_y,
                'weight_z'             => $l->weight_z,

                // semua kombinasi kerusakan (sudah di-cast array di model)
                'ik_items'             => $l->ik_items ?? [],

                // info tambahan (kalau mau dipakai nanti)
                'basal_area_m2'        => $l->basal_area_m2,
                'volume_m3'            => $l->volume_m3,
                'biomass_kg'           => $l->biomass_kg,

                // meta untuk UI
                'source'               => $source,        // task_log / initial_tree
                'is_initial'           => $isInitial,     // true untuk inventaris awal
                'source_label'         => $isInitial
                    ? 'Inventaris awal (Admin)'
                    : null,
            ];
        };

        // Log monitoring untuk task ini
        $logs = TreeLog::with('photos')
            ->where('task_id', $task->id)
            ->latest('checked_at')
            ->latest('id')
            ->take(100)
            ->get()
            ->map(function (TreeLog $l) use ($mapLog) {
                return $mapLog($l, 'task_log', false);
            });

        // Log awal pohon (inventaris admin)
        $initialTreeLog = null;
        if ($task->tree_id) {
            $initialTreeLogModel = TreeLog::with('photos')
                ->where('tree_id', $task->tree_id)
                ->whereNull('task_id')
                ->orderBy('checked_at') // paling awal
                ->orderBy('id')
                ->first();

            if ($initialTreeLogModel) {
                $initialTreeLog = $mapLog($initialTreeLogModel, 'initial_tree', true);
            }
        }

        $isAssigned = $task->assignees->contains('id', $user->id);
        $canComment = $user->isAdmin() || $isAssigned;

        // Map komentar untuk UI + izin edit/hapus (owner-only)
        $comments = $task->comments->map(function (TaskComment $c) use ($user) {
            $owner = $c->user_id === $user->id;

            return [
                'id'         => $c->id,
                'body'       => $c->body,
                'user_id'    => $c->user_id,
                'author'     => [
                    'name'     => $c->user?->name,
                    'username' => $c->user?->username,
                ],
                'created_at' => optional($c->created_at)->toIso8601String(),
                'updated_at' => optional($c->updated_at)->toIso8601String(),
                'can_update' => $owner,
                'can_delete' => $owner,
            ];
        });

        return Inertia::render('Tasks/Show', [
            'item' => [
                'id'       => $task->id,
                'id4'      => $task->id4, // 4 digit untuk display
                'title'    => $task->title,
                'type'     => $task->type,
                'status'   => $task->status,
                'priority' => $task->priority,

                // flag recurring/child (untuk tombol Stop Jadwal di UI)
                'parent_id'           => $task->parent_id,
                'is_recurring_parent' => $task->is_recurring_parent,
                'is_child_instance'   => $task->is_child_instance,

                // jadwal
                'schedule_frequency'  => $task->schedule_frequency,
                'schedule_start_date' => optional($task->schedule_start_date)->format('Y-m-d'),
                'schedule_until'      => optional($task->schedule_until)->format('Y-m-d'),

                // tanggal instance
                'start_date' => optional($task->start_date)->format('Y-m-d'),
                'due_date'   => optional($task->due_date)->format('Y-m-d'),

                // 🔸 Info kedekatan due date untuk detail
                'due_status'      => $dueStatus,
                'due_days_diff'   => $dueDaysDiff,
                'due_warning'     => $dueWarning,
                'has_due_warning' => $dueStatus !== null,

                'description' => $task->description,
                'notes'       => $task->notes,

                'tree_label' => $task->tree
                    ? ($task->tree->code . ' — ' . ($task->tree->local_name ?: ($task->tree->scientific_name ?: 'Tree')))
                    : '-',

                // objek tree
                'tree' => $task->tree ? [
                    'code'            => $task->tree->code,
                    'local_name'      => $task->tree->local_name,
                    'scientific_name' => $task->tree->scientific_name,
                    'site_name'       => $task->tree->site_name,
                    'diameter_dbh_cm' => $task->tree->diameter_dbh_cm,
                    'height_est_m'    => $task->tree->height_est_m,
                    'gps_lat'         => $task->tree->gps_lat,
                    'gps_lng'         => $task->tree->gps_lng,
                    'location_desc'   => $task->tree->location_desc,
                ] : null,

                'assignees_names' => $task->assignees->pluck('name')->values(),

                // log untuk task ini
                'logs'        => $logs,

                // log awal pohon (inventaris admin) → bisa dipin di UI
                'initial_log' => $initialTreeLog,

                // komentar
                'comments'    => $comments,
            ],

            'isAdmin'    => $user->isAdmin(),
            'isAssigned' => $isAssigned,
            'canComment' => $canComment,

            // Master X/Y/Z untuk dropdown di form log
            'damageLocations' => TreeDamageLocation::ordered()
                ->get(['id', 'code', 'name']),
            'damageTypes'     => TreeDamageType::ordered()
                ->get(['id', 'code', 'name']),
            'severityClasses' => TreeSeverityClass::ordered()
                ->get(['id', 'code', 'min_percent', 'max_percent']),
        ]);
    }

    public function edit(Task $task)
    {
        $this->authorizeEdit($task);

        $task->load(['assignees:id']);

        $trees = Tree::orderBy('code')
            ->get(['id', 'code', 'local_name', 'scientific_name'])
            ->map(fn($t) => [
                'id'              => $t->id,
                'code'            => $t->code,
                'local_name'      => $t->local_name,
                'scientific_name' => $t->scientific_name,
            ]);

        return Inertia::render('Tasks/Edit', [
            'item' => [
                'id'          => $task->id,
                'id4'         => $task->id4,
                'tree_id'     => $task->tree_id,
                'type'        => $task->type,
                'title'       => $task->title,
                'priority'    => $task->priority,
                'status'      => $task->status,

                // jadwal
                'schedule_frequency'  => $task->schedule_frequency,
                'schedule_start_date' => optional($task->schedule_start_date)->format('Y-m-d'),
                'schedule_until'      => optional($task->schedule_until)->format('Y-m-d'),

                // tanggal instance
                'start_date'          => optional($task->start_date)->format('Y-m-d'),
                'due_date'            => optional($task->due_date)->format('Y-m-d'),

                'description' => $task->description,
                'notes'       => $task->notes,
                'assignee_ids'=> $task->assignees->pluck('id')->map(fn($v) => (string) $v)->values(),
            ],
            'trees'      => $trees,
            'inspectors' => User::inspectors()->orderBy('name')->get(['id', 'name', 'username', 'email']),
        ]);
    }

    public function update(Request $request, Task $task)
    {
        $this->authorizeEdit($task);

        // Quick status-only update
        if ($request->has('status') && count($request->all()) === 1) {
            $data = $request->validate([
                // sekarang mengizinkan waiting_review juga
                'status' => ['required', Rule::in(['open', 'in_progress', 'waiting_review', 'done', 'canceled'])],
            ]);

            $oldStatus = $task->status;

            $payload = [
                'status'     => $data['status'],
                'updated_by' => auth()->id(),
            ];

            $payload['completed_at'] = $data['status'] === 'done'
                ? ($task->completed_at ?? now())
                : null;

            $task->update($payload);

            if ($oldStatus !== $data['status']) {
                $this->notifyTaskStatusChanged($task, $oldStatus, $data['status']);
            }

            return back()->with('success', 'Task updated.');
        }

        $baseRules = [
            'tree_id'        => ['required', 'integer', 'exists:trees,id'],
            'type'           => ['required', Rule::in(['scheduled', 'reactive'])],
            'title'          => ['required', 'string', 'max:191'],
            'priority'       => ['required', Rule::in(['low', 'medium', 'high', 'urgent'])],
            // form edit juga boleh pakai waiting_review
            'status'         => ['required', Rule::in(['open', 'in_progress', 'waiting_review', 'done', 'canceled'])],
            'description'    => ['required', 'string'],
            'notes'          => ['nullable', 'string'],
            'assignee_ids'   => ['sometimes', 'array'],
            'assignee_ids.*' => ['integer', 'exists:users,id'],
        ];

        $reactiveRules = [
            'start_date'          => ['nullable', 'date'],
            'due_date'            => ['required', 'date'],
            'schedule_frequency'  => ['nullable'],
            'schedule_start_date' => ['nullable'],
            'schedule_until'      => ['nullable'],
        ];

        $scheduledRules = [
            'start_date'          => ['nullable'],
            'due_date'            => ['nullable'],
            'schedule_frequency'  => ['required', Rule::in(['daily', 'weekly', 'monthly', 'quarterly', 'semiannual', 'yearly'])],
            'schedule_start_date' => ['required', 'date'],
            'schedule_until'      => ['nullable', 'date', 'after_or_equal:schedule_start_date'],
        ];

        $rules = $request->input('type') === 'scheduled'
            ? array_merge($baseRules, $scheduledRules)
            : array_merge($baseRules, $reactiveRules);

        $data = $request->validate($rules);

        // simpan assignee lama untuk deteksi yang baru
        $oldAssigneeIds = $task->assignees()
            ->pluck('users.id')
            ->map(fn($v) => (int) $v)
            ->all();

        $oldStatus = $task->status;
        $addedAssigneeIds = [];

        DB::transaction(function () use ($task, $data, $request, $oldAssigneeIds, &$addedAssigneeIds, $oldStatus) {
            $payload = [
                'tree_id'     => $data['tree_id'],
                'type'        => $data['type'],
                'title'       => $data['title'],
                'priority'    => $data['priority'],
                'status'      => $data['status'],
                'description' => $data['description'],
                'notes'       => $data['notes'] ?? null,
                'updated_by'  => auth()->id(),
            ];

            if ($data['type'] === 'reactive') {
                $payload['start_date']          = $data['start_date'] ?? null;
                $payload['due_date']            = $data['due_date'] ?? null;
                $payload['schedule_frequency']  = null;
                $payload['schedule_start_date'] = null;
                $payload['schedule_until']      = null;
            } else {
                $payload['schedule_frequency']  = $data['schedule_frequency'];
                $payload['schedule_start_date'] = $data['schedule_start_date'];
                $payload['schedule_until']      = $data['schedule_until'] ?? null;
                $payload['start_date']          = null;
                $payload['due_date']            = null;
            }

            // completed_at konsisten dengan status
            $payload['completed_at'] = $payload['status'] === 'done'
                ? ($task->completed_at ?? now())
                : null;

            $task->update($payload);

            // Sync assignees jika dikirim
            if ($request->filled('assignee_ids')) {
                $desired = collect($data['assignee_ids'])
                    ->map(fn($v) => (int) $v)
                    ->unique()
                    ->values();

                // deteksi yang baru (untuk notifikasi)
                $addedAssigneeIds = $desired
                    ->filter(fn($id) => !in_array($id, $oldAssigneeIds, true))
                    ->values()
                    ->all();

                foreach ($desired as $uid) {
                    $existing = $task->assignments()
                        ->withTrashed()
                        ->where('user_id', $uid)
                        ->first();

                    if ($existing) {
                        if ($existing->trashed()) {
                            $existing->restore();
                            $existing->update(['assigned_at' => now()]);
                        }
                    } else {
                        $task->assignees()->attach([
                            $uid => ['role' => 'member', 'assigned_at' => now()],
                        ]);
                    }
                }

                // soft-delete yang tidak lagi diinginkan
                $task->assignments()
                    ->whereNotIn('user_id', $desired)
                    ->delete();
            }
        });

        // 🔔 Notifikasi untuk assignee baru (jika ada)
        if (!empty($addedAssigneeIds)) {
            $this->notifyTaskAssigned($task, $addedAssigneeIds, 'updated');
        }

        // 🔔 Notifikasi perubahan status (jika berubah)
        if ($oldStatus !== $task->status) {
            $this->notifyTaskStatusChanged($task, $oldStatus, $task->status);
        }

        return back()->with('success', 'Task updated.');
    }

    public function destroy(Task $task)
    {
        $this->authorizeEdit($task);

        $task->delete();

        return redirect()
            ->route('tasks.index')
            ->with('success', 'Task deleted.');
    }

    public function assign(Request $request, Task $task)
    {
        $this->authorizeEdit($task);

        $data = $request->validate([
            'user_ids'   => ['required', 'array', 'min:1'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'role'       => ['nullable', 'string', 'max:50'],
        ]);

        $role = $data['role'] ?? 'member';
        $newlyAssigned = [];

        foreach (array_unique($data['user_ids']) as $uid) {
            $existing = $task->assignments()
                ->withTrashed()
                ->where('user_id', $uid)
                ->first();

            if ($existing && !$existing->trashed()) {
                continue;
            }

            if ($existing && $existing->trashed()) {
                $existing->restore();
                $existing->update([
                    'role'        => $role,
                    'assigned_at' => now(),
                ]);
                $newlyAssigned[] = (int) $uid;
            } else {
                $task->assignees()->attach([
                    (int) $uid => ['role' => $role, 'assigned_at' => now()],
                ]);
                $newlyAssigned[] = (int) $uid;
            }
        }

        // 🔔 Notifikasi hanya untuk yang benar-benar baru di-assign / direstore
        if (!empty($newlyAssigned)) {
            $this->notifyTaskAssigned($task, $newlyAssigned, 'assigned');
        }

        return back()->with('success', 'Inspectors assigned.');
    }

    public function unassign(Request $request, Task $task)
    {
        $this->authorizeEdit($task);

        $data = $request->validate([
            'user_ids'   => ['required', 'array', 'min:1'],
            'user_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $task->assignments()
            ->whereIn('user_id', $data['user_ids'])
            ->delete();

        return back()->with('success', 'Inspectors unassigned.');
    }

    /** PATCH /tasks/{task}/status (admin & inspector) */
    public function updateStatus(Request $request, Task $task)
    {
        $user = auth()->user();

        // Admin selalu boleh; inspector hanya jika assigned
        if (!$user->isAdmin()) {
            $isAssigned = $task->assignees()
                ->where('users.id', $user->id)
                ->exists();

            abort_unless($isAssigned, 403, 'Forbidden.');
        }

        // status sekarang juga mengizinkan waiting_review
        $data = $request->validate([
            'status' => ['required', Rule::in(['open', 'in_progress', 'waiting_review', 'done', 'canceled'])],
        ]);

        $requested = $data['status'];
        $target    = $requested;
        $oldStatus = $task->status;

        /**
         * ============================================================
         * ✅ START DATE GUARD (INSPECTOR ONLY)
         * - Inspector tidak boleh mulai sebelum start_date
         * - Admin tidak kena rule ini
         * ============================================================
         */
        if (
            !$user->isAdmin()
            && $requested === 'in_progress'
            && $task->start_date
        ) {
            $start = $task->start_date instanceof Carbon
                ? $task->start_date->copy()->startOfDay()
                : Carbon::parse($task->start_date)->startOfDay();

            if ($start->isFuture()) {
                abort(422, 'Task ini belum bisa dimulai sebelum tanggal ' . $start->toDateString());
            }
        }

        if ($user->isAdmin()) {
            $target = $requested;
        } else {
            // INSPECTOR:
            if ($requested === 'in_progress') {
                $target = 'in_progress';
            } elseif ($requested === 'done' || $requested === 'waiting_review') {
                $target = 'waiting_review';
            } else {
                abort(403, 'Forbidden.');
            }
        }

        $task->status     = $target;
        $task->updated_by = $user->id;

        // completed_at hanya ketika benar-benar DONE
        $task->completed_at = $target === 'done'
            ? ($task->completed_at ?? now())
            : null;

        $task->save();

        if ($oldStatus !== $target) {
            $this->notifyTaskStatusChanged($task, $oldStatus, $target);
        }

        return back()->with('success', 'Status updated.');
    }

    /**
     * 🔴 Hentikan jadwal berkala parent (Stop Recurring)
     *
     * - Hanya untuk ADMIN.
     * - Hanya untuk task type = scheduled (parent).
     * - Meng-set schedule_until.
     *   • daily      → hari ini.
     *   • non-daily  → hari ini - 1 (supaya periode berjalan tidak bikin instance baru).
     * - Anak yang sudah pernah dibuat TIDAK dihapus.
     * - Anak setelah tanggal ini tidak akan dibuat lagi oleh generator.
     */
    public function stopRecurring(Task $task)
    {
        $this->authorizeEdit($task);

        // pastikan ini task berkala
        if (
            $task->type !== Task::TYPE_SCHEDULED ||
            empty($task->schedule_frequency) ||
            empty($task->schedule_start_date)
        ) {
            return back()->with('error', 'Task ini bukan task berkala.');
        }

        $today = now()->toDateString();
        $freq  = $task->schedule_frequency;

        // Hitung tanggal berhenti efektif
        if ($freq === 'daily') {
            $effectiveStop = $today;
            $note = 'Karena jadwal harian, sistem menghentikan jadwal per hari ini.';
        } else {
            $effectiveStop = now()->subDay()->toDateString();
            $note = 'Karena jadwal bukan harian, sistem memakai tanggal berhenti efektif 1 hari sebelum hari ini, sehingga tidak akan membuat instance baru setelah periode berjalan.';

            // Jangan sampai sebelum schedule_start_date
            if (
                $task->schedule_start_date &&
                $effectiveStop < $task->schedule_start_date->toDateString()
            ) {
                $effectiveStop = $task->schedule_start_date->toDateString();
            }
        }

        // kalau sudah berhenti sebelumnya (schedule_until <= effectiveStop) → tidak perlu apa-apa
        if (
            $task->schedule_until &&
            $task->schedule_until->toDateString() <= $effectiveStop
        ) {
            return back()->with(
                'success',
                'Jadwal berkala sudah dihentikan sebelumnya (tanggal berhenti: ' .
                $task->schedule_until->toDateString() . ').'
            );
        }

        $task->schedule_until = $effectiveStop;
        $task->updated_by     = auth()->id();
        $task->save();

        return back()->with(
            'success',
            "Jadwal berkala dihentikan.\nTanggal berhenti efektif: {$effectiveStop}.\n{$note}"
        );
    }

    /* ---- guards ---- */

    protected function authorizeView(Task $task): void
    {
        $user = auth()->user();

        if ($user->isAdmin()) {
            return;
        }

        $assigned = $task->assignees()
            ->where('users.id', $user->id)
            ->exists();

        abort_unless($assigned, 403, 'Forbidden.');
    }

    protected function authorizeEdit(Task $task): void
    {
        abort_unless(auth()->user()->isAdmin(), 403, 'Only admin can modify tasks.');
    }

    /* ---- HELPER: DUE DATE META ---- */

    /**
     * Hitung meta kedekatan due date.
     *
     * @param  \Carbon\Carbon|string|null $dueDate
     * @param  string                     $status
     * @return array{0:?string,1:?int}   [statusFlag, daysDiff]
     */
    protected function computeDueMeta($dueDate, string $status): array
    {
        if (!$dueDate) {
            return [null, null];
        }

        // pastikan Carbon instance
        if ($dueDate instanceof Carbon) {
            $due = $dueDate->copy()->startOfDay();
        } else {
            $due = Carbon::parse($dueDate)->startOfDay();
        }

        $today = now()->startOfDay();
        $diff  = $today->diffInDays($due, false); // false → bisa negatif

        // kalau sudah done/canceled → tidak perlu warning, tapi tetap kembalikan diff
        if (in_array($status, ['done', 'canceled'], true)) {
            return [null, $diff];
        }

        $flag = null;
        if ($diff < 0) {
            $flag = 'overdue';
        } elseif ($diff === 0) {
            $flag = 'today';
        } elseif ($diff <= 3) {
            $flag = 'near';
        }

        return [$flag, $diff];
    }

    /* ---- EMAIL HELPERS ---- */

    protected function notifyTaskAssigned(Task $task, $userIds, string $reason = 'assigned'): void
    {
        $ids = collect((array) $userIds)
            ->map(fn($v) => (int) $v)
            ->filter()
            ->unique()
            ->values()
            ->all();

        if (empty($ids)) {
            return;
        }

        // pastikan relasi tree sudah ada untuk subject/body
        $task->loadMissing('tree:id,code,local_name,scientific_name,site_name');

        $recipients = User::whereIn('id', $ids)
            ->whereNotNull('email')
            ->get(['id', 'name', 'email']);

        if ($recipients->isEmpty()) {
            return;
        }

        $appName = config('app.name', 'Jejak Pohon');
        $taskNo  = $task->id4 ?? $task->id;
        $treeStr = $task->tree
            ? ($task->tree->code . ' — ' . ($task->tree->local_name ?: $task->tree->scientific_name ?: 'Tree'))
            : '-';

        $url = route('tasks.show', $task->id);

        $subjectPrefix = match ($reason) {
            'created'  => '[Task Baru]',
            'updated'  => '[Task Diperbarui]',
            'assigned' => '[Task Assigned]',
            default    => '[Task]',
        };

        $subject = "{$subjectPrefix} #{$taskNo} — {$task->title}";

        // 🔸 Dapatkan meta due untuk warning di email
        [$dueStatus, $dueDaysDiff] = $this->computeDueMeta($task->due_date, $task->status);

        $dueWarningLine = '';
        if ($dueStatus === 'overdue') {
            $days = abs($dueDaysDiff);
            $dueWarningLine = "⚠ PERINGATAN: Task ini sudah melewati due date sebanyak {$days} hari.\n";
        } elseif ($dueStatus === 'today') {
            $dueWarningLine = "⚠ PERINGATAN: Task ini jatuh tempo HARI INI.\n";
        } elseif ($dueStatus === 'near') {
            $dueWarningLine = "⚠ PERINGATAN: Task ini akan jatuh tempo dalam {$dueDaysDiff} hari.\n";
        }

        foreach ($recipients as $u) {
            Mail::raw(
                "Halo {$u->name},\n\n" .
                "Anda mendapat task pada sistem {$appName}.\n\n" .
                "Judul    : {$task->title}\n" .
                "Nomor    : #{$taskNo}\n" .
                "Pohon    : {$treeStr}\n" .
                "Prioritas: {$task->priority}\n" .
                "Status   : {$task->status}\n" .
                "Due date : " . ($task->due_date?->format('Y-m-d') ?? '-') . "\n" .
                ($dueWarningLine !== '' ? $dueWarningLine . "\n" : "") .
                "Detail task bisa dilihat di:\n{$url}\n\n" .
                "Terima kasih.",
                function ($message) use ($u, $subject, $appName) {
                    $message->to($u->email, $u->name)
                        ->subject($subject)
                        ->from(config('mail.from.address'), config('mail.from.name', $appName));
                }
            );
        }
    }

    /**
     * Kirim email ke semua assignee kalau status task berubah.
     */
    protected function notifyTaskStatusChanged(Task $task, ?string $oldStatus, string $newStatus): void
    {
        // ambil semua assignee yang punya email
        $task->loadMissing('assignees:id,name,email', 'tree:id,code,local_name,scientific_name,site_name');

        $recipients = $task->assignees
            ->filter(fn($u) => !empty($u->email));

        if ($recipients->isEmpty()) {
            return;
        }

        $appName = config('app.name', 'Jejak Pohon');
        $taskNo  = $task->id4 ?? $task->id;
        $treeStr = $task->tree
            ? ($task->tree->code . ' — ' . ($task->tree->local_name ?: $task->tree->scientific_name ?: 'Tree'))
            : '-';

        $url = route('tasks.show', $task->id);

        $subject = "[Task Status] #{$taskNo} — {$task->title} ({$newStatus})";

        $old = $oldStatus ?: '-';
        $new = $newStatus;

        // 🔸 Meta due untuk warning di email
        [$dueStatus, $dueDaysDiff] = $this->computeDueMeta($task->due_date, $task->status);
        $dueWarningLine = '';
        if ($dueStatus === 'overdue') {
            $days = abs($dueDaysDiff);
            $dueWarningLine = "⚠ PERINGATAN: Task ini sudah melewati due date sebanyak {$days} hari.\n";
        } elseif ($dueStatus === 'today') {
            $dueWarningLine = "⚠ PERINGATAN: Task ini jatuh tempo HARI INI.\n";
        } elseif ($dueStatus === 'near') {
            $dueWarningLine = "⚠ PERINGATAN: Task ini akan jatuh tempo dalam {$dueDaysDiff} hari.\n";
        }

        foreach ($recipients as $u) {
            Mail::raw(
                "Halo {$u->name},\n\n" .
                "Status task pada sistem {$appName} telah berubah.\n\n" .
                "Judul    : {$task->title}\n" .
                "Nomor    : #{$taskNo}\n" .
                "Pohon    : {$treeStr}\n" .
                "Status   : {$old} → {$new}\n" .
                "Prioritas: {$task->priority}\n" .
                "Due date : " . ($task->due_date?->format('Y-m-d') ?? '-') . "\n" .
                ($dueWarningLine !== '' ? $dueWarningLine . "\n" : "") .
                "Detail task bisa dilihat di:\n{$url}\n\n" .
                "Terima kasih.",
                function ($message) use ($u, $subject, $appName) {
                    $message->to($u->email, $u->name)
                        ->subject($subject)
                        ->from(config('mail.from.address'), config('mail.from.name', $appName));
                }
            );
        }
    }
}
