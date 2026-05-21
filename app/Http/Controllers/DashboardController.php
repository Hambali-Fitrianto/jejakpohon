<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Tree;
use App\Models\Task;
use App\Models\TreeLog;

class DashboardController extends Controller
{
    public function __invoke()
    {
        $user = auth()->user();

        // ✅ Viewer: hanya boleh lihat pohon → lempar ke halaman Trees
        if ((string) $user->role === 'viewer') {
            return redirect()->route('trees.index');
        }

        $isAdmin = $user->isAdmin();

        // ===== TREE STATS (berdasarkan status TLI baru) =====
        $trees_total  = Tree::count();
        $trees_sehat  = Tree::where('status', 'sehat')->count();
        $trees_ringan = Tree::where('status', 'kerusakan_ringan')->count();
        $trees_sedang = Tree::where('status', 'kerusakan_sedang')->count();
        $trees_berat  = Tree::where('status', 'kerusakan_berat')->count();

        // ===== LOGS =====
        $logs_today = TreeLog::whereDate('checked_at', now()->toDateString())->count();
        $logs_total = TreeLog::count();

        $recentLogs = TreeLog::with(['tree:id,code', 'task:id,title'])
            ->whereNotNull('task_id')
            ->latest('checked_at')
            ->take(10)
            ->get()
            ->map(fn ($l) => [
                'id'         => $l->id,
                'tree_id'    => $l->tree_id,
                'tree_code'  => $l->tree?->code,
                'task_id'    => $l->task_id,
                'task_title' => $l->task?->title,
                'officer'    => $l->officer_name,
                'checked_at' => optional($l->checked_at)->toDateTimeString(),
                'condition'  => $l->health_condition,
                'action'     => $l->maintenance_action,
                'dbh'        => $l->diameter_dbh_cm,
                'height'     => $l->height_est_m,
            ]);

        // ===== TASKS (bedakan admin vs non-admin) =====
        $baseTaskQuery = Task::query();

        if (!$isAdmin) {
            // Non-admin hanya lihat task yang ditugaskan kepadanya
            $baseTaskQuery->whereHas('assignees', function ($q) use ($user) {
                $q->where('users.id', $user->id);
            });
        }

        // Stats per status — dihitung dari base query (role-aware)
        $taskStats = [
            'open'        => (clone $baseTaskQuery)->where('status', 'open')->count(),
            'in_progress' => (clone $baseTaskQuery)->where('status', 'in_progress')->count(),
            'done'        => (clone $baseTaskQuery)->where('status', 'done')->count(),
            'canceled'    => (clone $baseTaskQuery)->where('status', 'canceled')->count(),
        ];

        // ===== RECENT TASKS + DATA POHON (untuk Maps) =====
        $recentTasks = (clone $baseTaskQuery)
            ->with([
                'tree:id,code,local_name,scientific_name,gps_lat,gps_lng,location_desc',
                'assignees:id,name',
            ])
            ->latest()
            ->get()
            ->map(function (Task $t) {
                return [
                    'id'       => $t->id,
                    'title'    => $t->title,
                    'priority' => $t->priority,
                    'status'   => $t->status,
                    'due_date' => optional($t->due_date)->format('Y-m-d'),

                    'tree_label' => $t->tree
                        ? ($t->tree->code . ' — ' . ($t->tree->local_name ?: ($t->tree->scientific_name ?: 'Tree')))
                        : '-',

                    'tree' => $t->tree ? [
                        'id'              => $t->tree->id,
                        'code'            => $t->tree->code,
                        'local_name'      => $t->tree->local_name,
                        'scientific_name' => $t->tree->scientific_name,
                        'gps_lat'         => $t->tree->gps_lat,
                        'gps_lng'         => $t->tree->gps_lng,
                        'location_desc'   => $t->tree->location_desc,
                    ] : null,

                    'assignees_names' => $t->assignees->pluck('name')->values(),
                    'assignee_ids'    => $t->assignees
                        ->pluck('id')
                        ->map(fn ($v) => (int) $v)
                        ->values(),
                ];
            });

        return Inertia::render('Dashboard', [
            'stats' => [
                'trees_total'  => $trees_total,
                'trees_sehat'  => $trees_sehat,
                'trees_ringan' => $trees_ringan,
                'trees_sedang' => $trees_sedang,
                'trees_berat'  => $trees_berat,
                'logs_today'   => $logs_today,
                'logs_total'   => $logs_total,
            ],
            'taskStats'   => $taskStats,
            'recentLogs'  => $recentLogs,
            'recentTasks' => $recentTasks,
            'can'         => [
                // ✅ superadmin juga true
                'createTree'   => $user->isAdmin(),
                'viewAllTasks' => $isAdmin,
            ],
        ]);
    }
}
