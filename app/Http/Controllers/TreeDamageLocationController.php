<?php

namespace App\Http\Controllers;

use App\Models\TreeDamageLocation;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TreeDamageLocationController extends Controller
{
    /**
     * List semua lokasi kerusakan.
     */
    public function index()
    {
        // pakai scope ordered() kalau ada, kalau tidak bisa orderBy('code')
        $rows = TreeDamageLocation::ordered()->get();

        return Inertia::render('TreeDamageLocations/Index', [
            'rows' => $rows,
        ]);
    }

    /**
     * Halaman form create terpisah (opsional).
     * Sekarang form create kita taruh di Index, tapi method ini tetap boleh ada.
     */
    public function create()
    {
        return Inertia::render('TreeDamageLocations/Create');
    }

    /**
     * Simpan data baru.
     */
    public function store(Request $request)
    {
        $data = $request->validate(
            [
                'code' => [
                    'required',
                    'integer',
                    'min:0',
                    'max:255',
                    'unique:tree_damage_locations,code',
                ],
                'name' => ['required', 'string', 'max:191'],
            ],
            [
                'code.required' => 'Kode wajib diisi.',
                'code.unique'   => 'Kode sudah digunakan.',
                'name.required' => 'Nama wajib diisi.',
            ]
        );

        TreeDamageLocation::create($data);

        return redirect()
            ->route('damage.locations.index')
            ->with('success', 'Lokasi kerusakan berhasil dibuat.');
    }

    /**
     * Detail satu lokasi (opsional).
     */
    public function show(TreeDamageLocation $treeDamageLocation)
    {
        return Inertia::render('TreeDamageLocations/Show', [
            'item' => $treeDamageLocation,
        ]);
    }

    /**
     * Halaman form edit terpisah (opsional).
     */
    public function edit(TreeDamageLocation $treeDamageLocation)
    {
        return Inertia::render('TreeDamageLocations/Edit', [
            'item' => $treeDamageLocation,
        ]);
    }

    /**
     * Update data.
     */
    public function update(Request $request, TreeDamageLocation $treeDamageLocation)
    {
        $data = $request->validate(
            [
                'code' => [
                    'required',
                    'integer',
                    'min:0',
                    'max:255',
                    Rule::unique('tree_damage_locations', 'code')->ignore($treeDamageLocation->id),
                ],
                'name' => ['required', 'string', 'max:191'],
            ],
            [
                'code.required' => 'Kode wajib diisi.',
                'code.unique'   => 'Kode sudah digunakan.',
                'name.required' => 'Nama wajib diisi.',
            ]
        );

        $treeDamageLocation->update($data);

        return redirect()
            ->route('damage.locations.index')
            ->with('success', 'Lokasi kerusakan berhasil diupdate.');
    }

    /**
     * Hapus data.
     */
    public function destroy(TreeDamageLocation $treeDamageLocation)
    {
        $treeDamageLocation->delete();

        return redirect()
            ->route('damage.locations.index')
            ->with('success', 'Lokasi kerusakan berhasil dihapus.');
    }
}
