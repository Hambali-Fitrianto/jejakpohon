<?php

namespace App\Http\Controllers;

use App\Models\TreeDamageType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TreeDamageTypeController extends Controller
{
    /**
     * List semua tipe kerusakan.
     */
    public function index()
    {
        $rows = TreeDamageType::ordered()->get();

        return Inertia::render('TreeDamageTypes/Index', [
            'rows' => $rows,
        ]);
    }

    /**
     * Halaman form create (opsional).
     */
    public function create()
    {
        return Inertia::render('TreeDamageTypes/Create');
    }

    /**
     * Simpan tipe kerusakan baru.
     */
    public function store(Request $request)
    {
        $data = $request->validate(
            [
                'code' => [
                    'required',
                    'string',
                    'max:4',
                    'unique:tree_damage_types,code',
                ],
                'name' => ['required', 'string', 'max:191'],
            ],
            [
                'code.required' => 'Kode wajib diisi.',
                'code.string'   => 'Kode harus berupa teks.',
                'code.max'      => 'Kode maksimal :max karakter.',
                'code.unique'   => 'Kode tersebut sudah digunakan.',

                'name.required' => 'Nama wajib diisi.',
                'name.string'   => 'Nama harus berupa teks.',
                'name.max'      => 'Nama maksimal :max karakter.',
            ]
        );

        TreeDamageType::create($data);

        return redirect()
            ->route('damage.types.index')
            ->with('success', 'Tipe kerusakan berhasil dibuat.');
    }

    /**
     * Detail satu tipe kerusakan (opsional).
     */
    public function show(TreeDamageType $treeDamageType)
    {
        return Inertia::render('TreeDamageTypes/Show', [
            'item' => $treeDamageType,
        ]);
    }

    /**
     * Halaman form edit (opsional).
     */
    public function edit(TreeDamageType $treeDamageType)
    {
        return Inertia::render('TreeDamageTypes/Edit', [
            'item' => $treeDamageType,
        ]);
    }

    /**
     * Update data tipe kerusakan.
     */
    public function update(Request $request, TreeDamageType $treeDamageType)
    {
        $data = $request->validate(
            [
                'code' => [
                    'required',
                    'string',
                    'max:4',
                    Rule::unique('tree_damage_types', 'code')->ignore($treeDamageType->id),
                ],
                'name' => ['required', 'string', 'max:191'],
            ],
            [
                'code.required' => 'Kode wajib diisi.',
                'code.string'   => 'Kode harus berupa teks.',
                'code.max'      => 'Kode maksimal :max karakter.',
                'code.unique'   => 'Kode tersebut sudah digunakan.',

                'name.required' => 'Nama wajib diisi.',
                'name.string'   => 'Nama harus berupa teks.',
                'name.max'      => 'Nama maksimal :max karakter.',
            ]
        );

        $treeDamageType->update($data);

        return redirect()
            ->route('damage.types.index')
            ->with('success', 'Tipe kerusakan berhasil diperbarui.');
    }

    /**
     * Hapus tipe kerusakan.
     */
    public function destroy(TreeDamageType $treeDamageType)
    {
        $treeDamageType->delete();

        return redirect()
            ->route('damage.types.index')
            ->with('success', 'Tipe kerusakan berhasil dihapus.');
    }
}
