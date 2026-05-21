<?php

namespace App\Http\Controllers\Report;

use App\Http\Controllers\Controller;
use App\Models\Tree;
use Inertia\Inertia;

class TreeReportController extends Controller
{
    // A. ALL jenis pohon
    public function byType()
    {
        $rows = Tree::query()
            ->whereNull('deleted_at')
            ->selectRaw('local_name, scientific_name, COUNT(*) as total')
            ->groupBy('local_name', 'scientific_name')
            ->orderByDesc('total')
            ->get();

        return Inertia::render('Reports/TreesByType', [
            'rows' => $rows,
        ]);
    }

    // B. Per blok (site)
    public function bySite()
    {
        $rows = Tree::query()
            ->whereNull('deleted_at')
            ->selectRaw('site_name, local_name, scientific_name, COUNT(*) as total')
            ->groupBy('site_name', 'local_name', 'scientific_name')
            ->orderBy('site_name')
            ->get()
            ->groupBy('site_name')
            ->map(function ($items, $siteName) {
                return [
                    'site_name' => $siteName,
                    'total' => $items->sum('total'),
                    'items' => $items->values(),
                ];
            })
            ->values();

        return Inertia::render('Reports/TreesBySite', [
            'report' => $rows,
        ]);
    }
}
