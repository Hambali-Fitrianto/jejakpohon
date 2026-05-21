<?php

namespace App\Http\Controllers;

use App\Models\Site;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Validation\Rule;

class SiteController extends Controller
{
    public function index(Request $request)
    {
        $q = trim((string) $request->get('q', ''));
        $rows = Site::search($q)
            ->ordered()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Sites/Index', [
            'rows'    => $rows,
            'filters' => ['q' => $q],
        ]);
    }

    public function create()
    {
        return Inertia::render('Sites/Create');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'        => ['required','string','max:191','unique:sites,name'],
            'code'        => ['nullable','string','max:50'],
            'description' => ['nullable','string'],
        ]);

        Site::create($data + [
            'created_by' => auth()->id(),
            'updated_by' => auth()->id(),
        ]);

        return redirect()
            ->route('sites.index')
            ->with('success', 'Site created.');
    }

    public function show(Site $site)
    {
        // ambil semua pohon di site ini (bisa dipaginate kalau perlu)
        $trees = $site->trees()
            ->orderBy('code')
            ->get([
                'id',
                'code',
                'rfid_tag',
                'scientific_name',
                'local_name',
                'status',
                'gps_lat',
                'gps_lng',
                'site_id',
            ]);

        return Inertia::render('Sites/Show', [
            'item' => [
                'id'          => $site->id,
                'name'        => $site->name,
                'code'        => $site->code,
                'description' => $site->description,
            ],
            // daftar pohon yang ada di site ini
            'trees' => $trees,
        ]);
    }

    public function edit(Site $site)
    {
        return Inertia::render('Sites/Edit', [
            'item' => [
                'id'          => $site->id,
                'name'        => $site->name,
                'code'        => $site->code,
                'description' => $site->description,
            ],
        ]);
    }

    public function update(Request $request, Site $site)
    {
        $data = $request->validate([
            'name'        => [
                'required',
                'string',
                'max:191',
                Rule::unique('sites','name')->ignore($site->id),
            ],
            'code'        => ['nullable','string','max:50'],
            'description' => ['nullable','string'],
        ]);

        $site->update($data + [
            'updated_by' => auth()->id(),
        ]);

        return back()->with('success', 'Site updated.');
    }

    public function destroy(Site $site)
    {
        $site->delete();

        return redirect()
            ->route('sites.index')
            ->with('success', 'Site deleted.');
    }
}
