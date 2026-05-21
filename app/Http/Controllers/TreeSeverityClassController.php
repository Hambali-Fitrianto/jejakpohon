<?php

namespace App\Http\Controllers;

use App\Models\TreeSeverityClass;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TreeSeverityClassController extends Controller
{
    /**
     * List semua kelas keparahan.
     */
    public function index()
    {
        $rows = TreeSeverityClass::ordered()->get();

        return Inertia::render('TreeSeverityClasses/Index', [
            'rows' => $rows,
        ]);
    }

    /**
     * Halaman create (kalau mau dipisah dari index).
     */
    public function create()
    {
        return Inertia::render('TreeSeverityClasses/Create');
    }

    /**
     * Simpan kelas keparahan baru.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'code'        => [
                'required',
                'integer',
                'min:0',
                'max:9',
                'unique:tree_severity_classes,code',
            ],
            'min_percent' => ['required', 'integer', 'min:0', 'max:100'],
            'max_percent' => ['required', 'integer', 'min:0', 'max:100', 'gte:min_percent'],
        ]);

        TreeSeverityClass::create($data);

        return back()->with('success', 'Kelas keparahan berhasil dibuat.');
    }

    /**
     * Detail satu kelas keparahan.
     */
    public function show(TreeSeverityClass $treeSeverityClass)
    {
        return Inertia::render('TreeSeverityClasses/Show', [
            'item' => $treeSeverityClass,
        ]);
    }

    /**
     * Halaman edit.
     */
    public function edit(TreeSeverityClass $treeSeverityClass)
    {
        return Inertia::render('TreeSeverityClasses/Edit', [
            'item' => $treeSeverityClass,
        ]);
    }

    /**
     * Update kelas keparahan.
     */
    public function update(Request $request, TreeSeverityClass $treeSeverityClass)
    {
        $data = $request->validate([
            'code'        => [
                'required',
                'integer',
                'min:0',
                'max:9',
                Rule::unique('tree_severity_classes', 'code')->ignore($treeSeverityClass->id),
            ],
            'min_percent' => ['required', 'integer', 'min:0', 'max:100'],
            'max_percent' => ['required', 'integer', 'min:0', 'max:100', 'gte:min_percent'],
        ]);

        $treeSeverityClass->update($data);

        return back()->with('success', 'Kelas keparahan berhasil diupdate.');
    }

    /**
     * Hapus kelas keparahan.
     */
    public function destroy(TreeSeverityClass $treeSeverityClass)
    {
        $treeSeverityClass->delete();

        return back()->with('success', 'Kelas keparahan berhasil dihapus.');
    }
}
