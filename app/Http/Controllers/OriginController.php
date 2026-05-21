<?php

namespace App\Http\Controllers;

use App\Models\TreeOrigin;              // 🟢 pakai model baru
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class OriginController extends Controller
{
    /**
     * Tampilkan daftar origin (master Asal).
     *
     * Route: origins.index
     */
    public function index(Request $request)
    {
        $q = trim((string) $request->get('q', ''));

        $query = TreeOrigin::query();

        if ($q !== '') {
            $query->where(function ($qq) use ($q) {
                $qq->where('name', 'like', '%' . $q . '%')
                    ->orWhere('code', 'like', '%' . $q . '%')
                    ->orWhere('description', 'like', '%' . $q . '%');
            });
        }

        $rows = $query
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Origins/Index', [
            'rows' => $rows,
            'filters' => [
                'q' => $q,
            ],
        ]);
    }

    /**
     * Form create origin.
     *
     * Route: origins.create
     */
    public function create()
    {
        return Inertia::render('Origins/Create');
    }

    /**
     * Simpan origin baru.
     *
     * Route: origins.store
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:191',
                // unik per name untuk baris aktif (deleted_at NULL)
                Rule::unique('tree_origins', 'name')->whereNull('deleted_at'),
            ],
            'code' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
        ]);

        $origin = TreeOrigin::create($data + [
            'created_by' => auth()->id(),
            'updated_by' => auth()->id(),
        ]);

        return redirect()
            ->route('origins.index')
            ->with('success', 'Origin berhasil dibuat.');
    }

    /**
     * Detail origin (opsional, kalau mau lihat satuan).
     *
     * Route: origins.show
     */
    public function show(TreeOrigin $origin)
    {
        return Inertia::render('Origins/Show', [
            'item' => [
                'id'          => $origin->id,
                'name'        => $origin->name,
                'code'        => $origin->code,
                'description' => $origin->description,
                'created_at'  => optional($origin->created_at)->toIso8601String(),
                'updated_at'  => optional($origin->updated_at)->toIso8601String(),
            ],
        ]);
    }

    /**
     * Form edit origin.
     *
     * Route: origins.edit
     */
    public function edit(TreeOrigin $origin)
    {
        return Inertia::render('Origins/Edit', [
            'item' => [
                'id'          => $origin->id,
                'name'        => $origin->name,
                'code'        => $origin->code,
                'description' => $origin->description,
            ],
        ]);
    }

    /**
     * Update origin.
     *
     * Route: origins.update
     */
    public function update(Request $request, TreeOrigin $origin)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:191',
                // unik per name, abaikan baris ini + hanya untuk deleted_at NULL
                Rule::unique('tree_origins', 'name')
                    ->ignore($origin->id)
                    ->whereNull('deleted_at'),
            ],
            'code' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
        ]);

        $origin->update($data + [
            'updated_by' => auth()->id(),
        ]);

        return redirect()
            ->route('origins.index')
            ->with('success', 'Origin berhasil diupdate.');
    }

    /**
     * Hapus (soft delete) origin.
     *
     * Route: origins.destroy
     */
    public function destroy(TreeOrigin $origin)
    {
        $origin->delete();

        return redirect()
            ->route('origins.index')
            ->with('success', 'Origin berhasil dihapus.');
    }
}
