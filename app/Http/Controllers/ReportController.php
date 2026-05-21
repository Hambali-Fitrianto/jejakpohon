<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Tree;

class ReportController extends Controller
{
    public function index()
    {
        // ===================== JENIS POHON (ALL) =====================
        $byType = Tree::query()
            ->whereNull('deleted_at')
            ->select('id', 'code', 'local_name')
            ->orderBy('local_name')
            ->get()
            ->groupBy(fn ($t) => $t->local_name ?: 'Tidak diketahui')
            ->map(function ($trees, $name) {
                return [
                    'name'  => $name,
                    'total' => $trees->count(),
                    'trees' => $trees->map(fn ($t) => [
                        'id'   => $t->id,
                        'code' => $t->code,
                    ])->values(),
                ];
            })
            ->values();

        // ===================== SEMUA BLOK 1–42 =====================
        $blocks = collect(range(1, 42))->map(function ($blockNumber) {

            $trees = Tree::query()
                ->whereNull('deleted_at')
                ->where('site_name', 'LIKE', "%{$blockNumber}%")
                ->select('id', 'code', 'local_name')
                ->get();

            $types = $trees
                ->groupBy(fn ($t) => $t->local_name ?: 'Tidak diketahui')
                ->map(function ($items, $type) {
                    return [
                        'name'  => $type,
                        'total' => $items->count(),
                        'trees' => $items->map(fn ($t) => [
                            'id'   => $t->id,
                            'code' => $t->code,
                        ])->values(),
                    ];
                })
                ->values();

            return [
                'site_name'    => "Blok {$blockNumber}",
                'block_number' => (string) $blockNumber,
                'total'        => $trees->count(),
                'types'        => $types,
            ];
        });

        return Inertia::render('Reports/Index', [
            'byType' => $byType,
            'bySite' => $blocks,
        ]);
    }
}
